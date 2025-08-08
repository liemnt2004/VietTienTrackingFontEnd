import React, { useState, useEffect, useRef, useCallback } from "react";
import * as L from "leaflet";
import FallbackMap from "./FallbackMap";

interface TrackingMapProps {
  deliveryLat: number;
  deliveryLng: number;
  vehicleLat: number;
  vehicleLng: number;
  customerName: string;
  driverName: string;
  vehiclePlate: string;
  deliveryAddress: string;
}

const TrackingMap: React.FC<TrackingMapProps> = ({
  deliveryLat,
  deliveryLng,
  vehicleLat,
  vehicleLng,
  customerName,
  driverName,
  vehiclePlate,
  deliveryAddress,
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const vehicleMarkerRef = useRef<L.Marker | null>(null);
  const deliveryMarkerRef = useRef<L.Marker | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);
  const isMapInitializedRef = useRef(false);

  const [routeCoordinates, setRouteCoordinates] = useState<[number, number][]>(
    []
  );
  const [routeDistance, setRouteDistance] = useState<number>(0);
  const [routeDuration, setRouteDuration] = useState<number>(0);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [useFallback, setUseFallback] = useState(false);

  // Memoized route fetching function
  const fetchRoute = useCallback(
    async (vLat: number, vLng: number) => {
      try {
        console.log(
          "🛣️ Fetching route from",
          vLat,
          vLng,
          "to",
          deliveryLat,
          deliveryLng
        );

        const response = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${vLng},${vLat};${deliveryLng},${deliveryLat}?overview=full&geometries=geojson&steps=true`,
          {
            method: "GET",
            mode: "cors",
            headers: { Accept: "application/json" },
          }
        );

        if (response.ok) {
          const data = await response.json();
          if (data.routes && data.routes.length > 0) {
            const route = data.routes[0];
            const coordinates = route.geometry.coordinates;

            const routePoints: [number, number][] = coordinates.map(
              (coord: [number, number]) => [coord[1], coord[0]]
            );

            setRouteCoordinates(routePoints);
            setRouteDistance(route.distance / 1000);
            setRouteDuration(route.duration / 60);

            console.log("✅ Route updated:", routePoints.length, "points");
          }
        }
      } catch (error) {
        console.error("❌ Failed to fetch route:", error);
      }
    },
    [deliveryLat, deliveryLng]
  );

  // Initialize map only once
  useEffect(() => {
    if (isMapInitializedRef.current || !mapRef.current) return;

    const initMap = async () => {
      try {
        console.log("🗺️ Initializing TrackingMap (ONE TIME ONLY)...");
        setIsLoading(true);
        setMapError(null);

        // Ensure Leaflet CSS is loaded
        if (!document.querySelector('link[href*="leaflet.css"]')) {
          const link = document.createElement("link");
          link.rel = "stylesheet";
          link.href =
            "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css";
          link.crossOrigin = "";
          document.head.appendChild(link);
          console.log("📄 Leaflet CSS added");
        }

        // Fix for default markers
        delete (L.Icon.Default.prototype as any)._getIconUrl;
        L.Icon.Default.mergeOptions({
          iconRetinaUrl:
            "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
          iconUrl:
            "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
          shadowUrl:
            "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
        });

        // Calculate center point
        const centerLat = (vehicleLat + deliveryLat) / 2;
        const centerLng = (vehicleLng + deliveryLng) / 2;

        // Create map instance
        if (!mapRef.current) {
          throw new Error("Map container not found");
        }

        const leafletMap = L.map(mapRef.current, {
          zoomControl: true,
          attributionControl: true,
          preferCanvas: false,
        }).setView([centerLat, centerLng], 13);

        mapInstanceRef.current = leafletMap;

        // Force map to resize after initialization
        setTimeout(() => {
          leafletMap.invalidateSize();
        }, 100);

        // Add OpenStreetMap tiles
        const tileLayer = L.tileLayer(
          "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
          {
            attribution: "© OpenStreetMap contributors",
            maxZoom: 19,
            crossOrigin: true,
          }
        );

        tileLayer.on("load", () => {
          console.log("🎨 Map tiles loaded");
          setIsLoading(false);
        });

        tileLayer.on("tileerror", (e) => {
          console.error("❌ Tile loading error:", e);
          setMapError("Không thể tải bản đồ. Vui lòng kiểm tra kết nối mạng.");
        });

        tileLayer.addTo(leafletMap);

        // Custom icons
        const vehicleIcon = L.divIcon({
          html: '<div style="background: #ff9500; border: 2px solid white; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; font-size: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">🚛</div>',
          className: "custom-marker vehicle-marker",
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });

        const deliveryIcon = L.divIcon({
          html: '<div style="background: #34c759; border: 2px solid white; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; font-size: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">📍</div>',
          className: "custom-marker delivery-marker",
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });

        // Add markers (will be updated later)
        const vMarker = L.marker([vehicleLat, vehicleLng], {
          icon: vehicleIcon,
        }).addTo(leafletMap);
        const dMarker = L.marker([deliveryLat, deliveryLng], {
          icon: deliveryIcon,
        }).addTo(leafletMap);

        vehicleMarkerRef.current = vMarker;
        deliveryMarkerRef.current = dMarker;

        isMapInitializedRef.current = true;
        console.log("✅ Map initialization completed - WILL NOT RE-RUN");
      } catch (error) {
        console.error("❌ Error initializing map:", error);
        setUseFallback(true);
        setIsLoading(false);
      }
    };

    initMap();
  }, []); // Empty dependency - run only once

  // Update vehicle marker position (separate from map initialization)
  useEffect(() => {
    if (!mapInstanceRef.current || !vehicleMarkerRef.current) return;

    console.log("📍 Updating vehicle marker position:", vehicleLat, vehicleLng);

    // Update marker position
    vehicleMarkerRef.current.setLatLng([vehicleLat, vehicleLng]);

    // Update popup content
    vehicleMarkerRef.current.setPopupContent(`
      <div style="font-family: Arial, sans-serif;">
        <h4 style="margin: 0 0 8px 0; color: #ff9500;">🚛 Xe giao hàng</h4>
        <p style="margin: 4px 0;"><strong>Tài xế:</strong> ${driverName}</p>
        <p style="margin: 4px 0;"><strong>Biển số:</strong> ${vehiclePlate}</p>
        <p style="margin: 4px 0; font-size: 12px; color: #666;">
          Vị trí: ${vehicleLat.toFixed(6)}, ${vehicleLng.toFixed(6)}
        </p>
      </div>
    `);

    // Fetch new route
    fetchRoute(vehicleLat, vehicleLng);
  }, [vehicleLat, vehicleLng, driverName, vehiclePlate, fetchRoute]);

  // Update delivery marker (separate from map initialization)
  useEffect(() => {
    if (!mapInstanceRef.current || !deliveryMarkerRef.current) return;

    console.log("🎯 Updating delivery marker");

    deliveryMarkerRef.current.setLatLng([deliveryLat, deliveryLng]);
    deliveryMarkerRef.current.setPopupContent(`
      <div style="font-family: Arial, sans-serif;">
        <h4 style="margin: 0 0 8px 0; color: #34c759;">📍 Điểm giao hàng</h4>
        <p style="margin: 4px 0;"><strong>Khách hàng:</strong> ${customerName}</p>
        <p style="margin: 4px 0;"><strong>Địa chỉ:</strong> ${deliveryAddress}</p>
        <p style="margin: 4px 0; font-size: 12px; color: #666;">
          Tọa độ: ${deliveryLat.toFixed(6)}, ${deliveryLng.toFixed(6)}
        </p>
      </div>
    `);
  }, [deliveryLat, deliveryLng, customerName, deliveryAddress]);

  // Update route on map (separate from map initialization)
  useEffect(() => {
    if (!mapInstanceRef.current || routeCoordinates.length === 0) return;

    console.log("🛣️ Updating route on map");

    // Remove existing route
    if (routeLayerRef.current) {
      mapInstanceRef.current.removeLayer(routeLayerRef.current);
    }

    // Add new route
    const routeLine = L.polyline(routeCoordinates, {
      color: "#007AFF",
      weight: 4,
      opacity: 0.8,
      className: "route-line",
    }).addTo(mapInstanceRef.current);

    routeLayerRef.current = routeLine;

    // Fit bounds to show all elements
    if (vehicleMarkerRef.current && deliveryMarkerRef.current) {
      const group = L.featureGroup([
        vehicleMarkerRef.current,
        deliveryMarkerRef.current,
        routeLine,
      ]);

      mapInstanceRef.current.fitBounds(group.getBounds(), {
        padding: [20, 20],
      });
    }
  }, [routeCoordinates]);

  // Listen for real-time updates
  useEffect(() => {
    const handleVehicleLocationUpdate = (event: CustomEvent) => {
      const { lat, lng, vehiclePlate: updatedPlate } = event.detail;

      if (
        updatedPlate === vehiclePlate &&
        vehicleMarkerRef.current &&
        mapInstanceRef.current
      ) {
        console.log("🔄 Real-time update received:", { lat, lng });

        // Update marker position immediately
        vehicleMarkerRef.current.setLatLng([lat, lng]);

        // Fetch new route
        fetchRoute(lat, lng);
      }
    };

    window.addEventListener(
      "vehicleLocationUpdated",
      handleVehicleLocationUpdate as EventListener
    );

    return () => {
      window.removeEventListener(
        "vehicleLocationUpdated",
        handleVehicleLocationUpdate as EventListener
      );
    };
  }, [vehiclePlate, fetchRoute]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        console.log("🧹 Cleaning up map");
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        isMapInitializedRef.current = false;
      }
    };
  }, []);

  // Use fallback if needed
  if (useFallback) {
    return (
      <FallbackMap
        deliveryLat={deliveryLat}
        deliveryLng={deliveryLng}
        vehicleLat={vehicleLat}
        vehicleLng={vehicleLng}
        customerName={customerName}
        driverName={driverName}
        vehiclePlate={vehiclePlate}
        deliveryAddress={deliveryAddress}
      />
    );
  }

  return (
    <div className="tracking-map-container">
      <div className="map-header">
        <h3 className="map-title">Bản đồ theo dõi</h3>
        <div className="map-info">
          <span className="distance-info">
            Khoảng cách: ~{routeDistance.toFixed(1)} km
          </span>
          <span className="eta-info">
            ETA: ~{Math.round(routeDuration)} phút
          </span>
        </div>
      </div>

      <div className="tracking-map-wrapper" style={{ position: "relative" }}>
        {isLoading && (
          <div className="map-loading">
            <div className="loading-spinner"></div>
            <span>Đang tải bản đồ...</span>
          </div>
        )}

        {mapError && (
          <div className="map-unavailable">
            <div className="map-unavailable-text">
              <div style={{ marginBottom: "8px" }}>🗺️</div>
              <div>{mapError}</div>
              <button
                onClick={() => window.location.reload()}
                style={{
                  marginTop: "12px",
                  padding: "8px 16px",
                  background: "#007AFF",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                }}
              >
                Thử lại
              </button>
            </div>
          </div>
        )}

        {/* Leaflet Map Container */}
        <div
          ref={mapRef}
          className="leaflet-map-container"
          style={{
            height: "400px",
            width: "100%",
            borderRadius: "12px",
            overflow: "hidden",
            border: "1px solid #e0e0e0",
            display: isLoading || mapError ? "none" : "block",
            position: "relative",
            zIndex: 1,
          }}
        />
      </div>

      {/* Leaflet CSS */}
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css"
        integrity="sha512-h9FcoyWjHcOcmEVkxOfTLnmZFWIH0iZhZT1H2TbOq55xssQGEJHEaIm+PgoUaZbRvQTNTluNOEfb1ZRy6D3BOw=="
        crossOrigin=""
      />
    </div>
  );
};

export default TrackingMap;
