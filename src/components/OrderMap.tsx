import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in React Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Create custom icons using CSS and emoji
const createCustomIcon = (emoji: string, color: string) => {
  return L.divIcon({
    html: `<div style="
      background: ${color};
      width: 35px;
      height: 35px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      border: 3px solid white;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      animation: pulse 2s infinite;
    ">${emoji}</div>`,
    className: 'custom-marker',
    iconSize: [35, 35],
    iconAnchor: [17, 17],
    popupAnchor: [0, -17],
  });
};

const vehicleIcon = createCustomIcon('🚛', '#ff9500');
const deliveryIcon = createCustomIcon('📍', '#34c759');

interface OrderMapProps {
  deliveryLat: number;
  deliveryLng: number;
  vehicleLat: number;
  vehicleLng: number;
  customerName: string;
  driverName: string;
  vehiclePlate: string;
  deliveryAddress: string;
}

const OrderMap: React.FC<OrderMapProps> = ({
  deliveryLat,
  deliveryLng,
  vehicleLat,
  vehicleLng,
  customerName,
  driverName,
  vehiclePlate,
  deliveryAddress
}) => {
  const [mapKey, setMapKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [routeCoordinates, setRouteCoordinates] = useState<[number, number][]>([]);
  const [routeDistance, setRouteDistance] = useState<number>(0);
  const [routeDuration, setRouteDuration] = useState<number>(0);

  const [mapError, setMapError] = useState(false);
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const [mapType, setMapType] = useState<'standard' | 'satellite' | 'hybrid'>('standard');
  const [currentVehicleLat, setCurrentVehicleLat] = useState(vehicleLat);
  const [currentVehicleLng, setCurrentVehicleLng] = useState(vehicleLng);

  // Calculate center point between vehicle and delivery location
  const centerLat = (deliveryLat + currentVehicleLat) / 2;
  const centerLng = (deliveryLng + currentVehicleLng) / 2;

  // Calculate distance for zoom level
  const latDiff = Math.abs(deliveryLat - currentVehicleLat);
  const lngDiff = Math.abs(deliveryLng - currentVehicleLng);
  const maxDiff = Math.max(latDiff, lngDiff);
  
  // Determine zoom level based on distance
  let zoom = 13;
  if (maxDiff > 0.1) zoom = 10;
  else if (maxDiff > 0.05) zoom = 11;
  else if (maxDiff > 0.02) zoom = 12;
  else if (maxDiff > 0.01) zoom = 13;
  else zoom = 14;

  // Fetch real route from OSRM API
  const fetchRealRoute = async () => {
    try {
      console.log('Fetching route from OSRM...');

      // Try multiple routing services
      let response;

      try {
        // First try OSRM
        response = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${currentVehicleLng},${currentVehicleLat};${deliveryLng},${deliveryLat}?overview=full&geometries=geojson`,
          {
            method: 'GET',
            mode: 'cors',
            headers: {
              'Accept': 'application/json',
            }
          }
        );
      } catch (corsError) {
        console.log('OSRM CORS error, trying alternative...');
        // If CORS fails, try alternative service or use fallback
        throw new Error('CORS blocked');
      }

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('OSRM Response:', data);

      if (data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        const coordinates = route.geometry.coordinates;

        // Convert from [lng, lat] to [lat, lng] format
        const routePoints: [number, number][] = coordinates.map((coord: [number, number]) => [coord[1], coord[0]]);

        setRouteCoordinates(routePoints);
        setRouteDistance(route.distance / 1000); // Convert to km
        setRouteDuration(route.duration / 60); // Convert to minutes

        console.log('Route loaded successfully:', routePoints.length, 'points');
      } else {
        throw new Error('No route found in response');
      }

    } catch (error) {
      console.error('Error fetching route:', error);

      // Fallback to straight line with some curve
      const latDiff = deliveryLat - currentVehicleLat;
      const lngDiff = deliveryLng - currentVehicleLng;

      const points: [number, number][] = [];
      const numPoints = 20;

      for (let i = 0; i <= numPoints; i++) {
        const t = i / numPoints;

        // Add some curve to make it look more realistic
        const curveFactor = Math.sin(t * Math.PI) * 0.003;

        const lat = currentVehicleLat + (latDiff * t) + curveFactor;
        const lng = currentVehicleLng + (lngDiff * t) + curveFactor;

        points.push([lat, lng]);
      }

      setRouteCoordinates(points);

      const fallbackDistance = calculateDistance(currentVehicleLat, currentVehicleLng, deliveryLat, deliveryLng);
      setRouteDistance(fallbackDistance * 1.3); // Add 30% for realistic road distance
      setRouteDuration((fallbackDistance * 1.3) / 30 * 60); // 30 km/h average speed

      console.log('Using fallback route with', points.length, 'points');
    }
  };

  // Calculate estimated distance (rough calculation)
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // Force re-render when coordinates change and fetch real route
  useEffect(() => {
    setMapKey(prev => prev + 1);
    fetchRealRoute();
  }, [deliveryLat, deliveryLng, currentVehicleLat, currentVehicleLng]);

  // Check if Leaflet is available
  useEffect(() => {
    const checkLeaflet = () => {
      try {
        if (typeof L !== 'undefined' && L.Map) {
          setLeafletLoaded(true);
          console.log('Leaflet loaded successfully');
        } else {
          throw new Error('Leaflet not available');
        }
      } catch (error) {
        console.error('Leaflet loading error:', error);
        setMapError(true);
        setLeafletLoaded(false);
      }
    };

    // Check immediately and after a delay
    checkLeaflet();
    const timer = setTimeout(checkLeaflet, 1000);

    return () => clearTimeout(timer);
  }, []);

  // Simulate map loading
  useEffect(() => {
    if (leafletLoaded) {
      const timer = setTimeout(() => {
        setIsLoading(false);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [leafletLoaded]);

  // Listen for real-time vehicle location updates
  useEffect(() => {
    const handleVehicleLocationUpdate = (event: CustomEvent) => {
      const { lat, lng, vehiclePlate: updatedPlate } = event.detail;

      console.log('🎯 OrderMap: Received location update event:', {
        lat, lng, updatedPlate, currentVehiclePlate: vehiclePlate
      });

      // Only update if this is the same vehicle
      if (updatedPlate === vehiclePlate) {
        console.log('✅ OrderMap: Updating vehicle location:', { lat, lng });
        setCurrentVehicleLat(lat);
        setCurrentVehicleLng(lng);
      } else {
        console.log('❌ OrderMap: Vehicle plate mismatch, ignoring update');
      }
    };

    console.log('🎧 OrderMap: Setting up event listener for vehicle:', vehiclePlate);
    window.addEventListener('vehicleLocationUpdated', handleVehicleLocationUpdate as EventListener);

    return () => {
      console.log('🔇 OrderMap: Removing event listener for vehicle:', vehiclePlate);
      window.removeEventListener('vehicleLocationUpdated', handleVehicleLocationUpdate as EventListener);
    };
  }, [vehiclePlate, deliveryLat, deliveryLng]);

  // Update vehicle position when props change
  useEffect(() => {
    console.log('🚗 OrderMap: Props changed, updating vehicle position:', {
      vehicleLat, vehicleLng, vehiclePlate
    });
    setCurrentVehicleLat(vehicleLat);
    setCurrentVehicleLng(vehicleLng);
  }, [vehicleLat, vehicleLng]);



  // Use route data if available, otherwise fallback to calculated distance
  const displayDistance = routeDistance > 0 ? routeDistance : calculateDistance(currentVehicleLat, currentVehicleLng, deliveryLat, deliveryLng);
  const displayDuration = routeDuration > 0 ? Math.round(routeDuration) : Math.round(displayDistance / 30 * 60);

  // If map has error or Leaflet not loaded, show fallback UI
  if (mapError || !leafletLoaded) {
    return (
      <div className="map-container">
        <div className="map-header">
          <h3 className="map-title">Thông tin vị trí</h3>
          <div className="map-info">
            <span className="distance-info">
              Khoảng cách: ~{displayDistance.toFixed(1)} km
            </span>
            <span className="eta-info">
              ETA: ~{displayDuration} phút
            </span>
          </div>
        </div>

        <div className="map-fallback">
          <div className="location-card">
            <div className="location-item-fallback">
              <span className="location-emoji">🚛</span>
              <div>
                <h4>Xe giao hàng</h4>
                <p><strong>Tài xế:</strong> {driverName}</p>
                <p><strong>Biển số:</strong> {vehiclePlate}</p>
                <p><strong>Vị trí:</strong> {vehicleLat.toFixed(6)}, {vehicleLng.toFixed(6)}</p>
              </div>
            </div>

            <div className="route-line-fallback"></div>

            <div className="location-item-fallback">
              <span className="location-emoji">📍</span>
              <div>
                <h4>Điểm giao hàng</h4>
                <p><strong>Khách hàng:</strong> {customerName}</p>
                <p><strong>Địa chỉ:</strong> {deliveryAddress}</p>
                <p><strong>Tọa độ:</strong> {deliveryLat.toFixed(6)}, {deliveryLng.toFixed(6)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="map-container">
      <div className="map-header">
        <h3 className="map-title">Bản đồ theo dõi</h3>
        <div className="map-info">
          <span className="distance-info">
            Khoảng cách: ~{displayDistance.toFixed(1)} km
          </span>
          <span className="eta-info">
            ETA: ~{displayDuration} phút
          </span>

        </div>

        {/* Map Type Toggle */}
        <div className="map-toggle">
          <button
            className={`toggle-btn ${mapType === 'standard' ? 'active' : ''}`}
            onClick={() => setMapType('standard')}
          >
            🗺️ Bản đồ
          </button>
          <button
            className={`toggle-btn ${mapType === 'satellite' ? 'active' : ''}`}
            onClick={() => setMapType('satellite')}
          >
            🛰️ Vệ tinh
          </button>
          <button
            className={`toggle-btn ${mapType === 'hybrid' ? 'active' : ''}`}
            onClick={() => setMapType('hybrid')}
          >
            🌍 Hybrid
          </button>
        </div>
      </div>
      
      <div className="map-wrapper">
        {isLoading && (
          <div className="map-loading">
            <div className="loading-spinner"></div>
            <span>Đang tải bản đồ...</span>
          </div>
        )}
        <MapContainer
          key={mapKey}
          center={[centerLat, centerLng]}
          zoom={zoom}
          style={{
            height: '400px',
            width: '100%',
            borderRadius: '16px',
            opacity: isLoading ? 0 : 1,
            transition: 'opacity 0.5s ease'
          }}
          zoomControl={true}
          whenReady={() => {
            console.log('Map is ready');
            setTimeout(() => setIsLoading(false), 500);
          }}
        >
          {mapType === 'standard' ? (
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              maxZoom={19}
            />
          ) : mapType === 'satellite' ? (
            <TileLayer
              attribution='&copy; <a href="https://www.esri.com/">Esri</a> &mdash; Source: Esri, Maxar, Earthstar Geographics'
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              maxZoom={19}
            />
          ) : (
            <>
              {/* Satellite base layer */}
              <TileLayer
                attribution='&copy; <a href="https://www.esri.com/">Esri</a> &mdash; Source: Esri, Maxar, Earthstar Geographics'
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                maxZoom={19}
              />
              {/* OpenStreetMap overlay for roads and labels */}
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                maxZoom={19}
                opacity={0.4}
                className="hybrid-overlay"
              />
            </>
          )}
          
          {/* Vehicle Marker */}
          <Marker
            position={[currentVehicleLat, currentVehicleLng]}
            icon={vehicleIcon}
          >
            <Popup>
              <div className="popup-content">
                <h4>🚛 Xe giao hàng</h4>
                <p><strong>Tài xế:</strong> {driverName}</p>
                <p><strong>Biển số:</strong> {vehiclePlate}</p>
              </div>
            </Popup>
          </Marker>

          {/* Delivery Location Marker */}
          <Marker 
            position={[deliveryLat, deliveryLng]} 
            icon={deliveryIcon}
          >
            <Popup>
              <div className="popup-content">
                <h4>📍 Điểm giao hàng</h4>
                <p><strong>Khách hàng:</strong> {customerName}</p>
                <p><strong>Địa chỉ:</strong> {deliveryAddress}</p>
              </div>
            </Popup>
          </Marker>

          {/* Route Line */}
          {routeCoordinates.length > 0 && (
            <>
              {/* Background line for better visibility */}
              <Polyline
                positions={routeCoordinates}
                color={mapType === 'standard' ? "#FFFFFF" : "#000000"}
                weight={8}
                opacity={mapType === 'standard' ? 0.9 : 0.7}
              />
              {/* Main route line */}
              <Polyline
                positions={routeCoordinates}
                color={mapType === 'standard' ? "#007AFF" : "#00D4FF"}
                weight={5}
                opacity={1}
                dashArray={routeCoordinates.length > 20 ? undefined : "8, 8"}
              />
            </>
          )}
        </MapContainer>
      </div>

      {/* Map Legend */}
      <div className="map-legend">
        <div className="legend-item">
          <div className="legend-icon vehicle-legend"></div>
          <span>Xe giao hàng</span>
        </div>
        <div className="legend-item">
          <div className="legend-icon delivery-legend"></div>
          <span>Điểm giao hàng</span>
        </div>
        <div className="legend-item">
          <div className="legend-line"></div>
          <span>Tuyến đường</span>
        </div>
      </div>
    </div>
  );
};

export default OrderMap;
