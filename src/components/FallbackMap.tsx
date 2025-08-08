import React from 'react';

interface FallbackMapProps {
  deliveryLat: number;
  deliveryLng: number;
  vehicleLat: number;
  vehicleLng: number;
  customerName: string;
  driverName: string;
  vehiclePlate: string;
  deliveryAddress: string;
}

const FallbackMap: React.FC<FallbackMapProps> = ({
  deliveryLat,
  deliveryLng,
  vehicleLat,
  vehicleLng,
  customerName,
  driverName,
  vehiclePlate,
  deliveryAddress
}) => {
  // Calculate distance (rough estimation)
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const distance = calculateDistance(vehicleLat, vehicleLng, deliveryLat, deliveryLng);
  const estimatedTime = Math.round(distance * 2); // Rough estimate: 2 minutes per km

  return (
    <div className="tracking-map-container">
      <div className="map-header">
        <h3 className="map-title">Thông tin vị trí</h3>
        <div className="map-info">
          <span className="distance-info">
            Khoảng cách: ~{distance.toFixed(1)} km
          </span>
          <span className="eta-info">
            ETA: ~{estimatedTime} phút
          </span>
        </div>
      </div>

      <div className="fallback-map-wrapper">
        <div className="visual-map">
          <div className="map-background">
            <div className="map-grid"></div>
            
            {/* Vehicle Marker */}
            <div 
              className="map-marker vehicle-marker"
              style={{
                left: '25%',
                top: '70%'
              }}
            >
              <div className="marker-icon" style={{ background: '#007AFF' }}>
                🚛
              </div>
              <div className="marker-label">
                <strong>{driverName}</strong><br/>
                {vehiclePlate}
              </div>
            </div>

            {/* Delivery Marker */}
            <div 
              className="map-marker delivery-marker"
              style={{
                left: '75%',
                top: '30%'
              }}
            >
              <div className="marker-icon" style={{ background: '#34C759' }}>
                📍
              </div>
              <div className="marker-label">
                <strong>{customerName}</strong><br/>
                Điểm giao hàng
              </div>
            </div>

            {/* Route Line */}
            <svg 
              className="route-line"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none'
              }}
            >
              <defs>
                <marker
                  id="arrowhead"
                  markerWidth="10"
                  markerHeight="7"
                  refX="9"
                  refY="3.5"
                  orient="auto"
                >
                  <polygon
                    points="0 0, 10 3.5, 0 7"
                    fill="#007AFF"
                  />
                </marker>
              </defs>
              <path
                d="M 25% 70% Q 50% 40% 75% 30%"
                stroke="#007AFF"
                strokeWidth="3"
                fill="none"
                strokeDasharray="5,5"
                markerEnd="url(#arrowhead)"
              />
            </svg>
          </div>
        </div>

        {/* Location Details */}
        <div className="location-details">
          <div className="location-item">
            <div className="location-icon" style={{ background: '#007AFF' }}>🚛</div>
            <div className="location-info">
              <div className="location-title">Vị trí xe</div>
              <div className="location-coords">
                {vehicleLat.toFixed(6)}, {vehicleLng.toFixed(6)}
              </div>
            </div>
          </div>

          <div className="location-item">
            <div className="location-icon" style={{ background: '#34C759' }}>📍</div>
            <div className="location-info">
              <div className="location-title">Điểm giao hàng</div>
              <div className="location-address">{deliveryAddress}</div>
              <div className="location-coords">
                {deliveryLat.toFixed(6)}, {deliveryLng.toFixed(6)}
              </div>
            </div>
          </div>
        </div>

        {/* Map Note */}
        <div className="map-note">
          <div style={{ fontSize: '0.9rem', color: '#8E8E93', textAlign: 'center', marginTop: '16px' }}>
            📱 Bản đồ tương tác không khả dụng trong môi trường này
          </div>
        </div>
      </div>
    </div>
  );
};

export default FallbackMap;
