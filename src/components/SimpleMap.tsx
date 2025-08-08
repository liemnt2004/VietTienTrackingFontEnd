import React from 'react';

interface SimpleMapProps {
  deliveryLat: number;
  deliveryLng: number;
  vehicleLat: number;
  vehicleLng: number;
  customerName: string;
  driverName: string;
  vehiclePlate: string;
  deliveryAddress: string;
}

const SimpleMap: React.FC<SimpleMapProps> = ({
  deliveryLat,
  deliveryLng,
  vehicleLat,
  vehicleLng,
  customerName,
  driverName,
  vehiclePlate,
  deliveryAddress
}) => {
  // Calculate distance using Haversine formula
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

  const distance = calculateDistance(vehicleLat, vehicleLng, deliveryLat, deliveryLng);
  const duration = Math.round((distance * 1.3) / 30 * 60); // 30 km/h average speed

  return (
    <div className="simple-map-container">
      <div className="map-header">
        <h3 className="map-title">Bản đồ theo dõi</h3>
        <div className="map-info">
          <span className="distance-info">
            Khoảng cách: ~{(distance * 1.3).toFixed(1)} km
          </span>
          <span className="eta-info">
            ETA: ~{duration} phút
          </span>
          <span className="route-status">
            🗺️ Bản đồ đơn giản
          </span>
        </div>
      </div>
      
      <div className="simple-map-wrapper">
        {/* Visual Map Representation */}
        <div className="visual-map">
          <div className="map-background">
            {/* Grid pattern to simulate map */}
            <div className="map-grid"></div>
            
            {/* Vehicle marker */}
            <div 
              className="map-marker vehicle-marker"
              style={{
                top: '20%',
                left: '30%'
              }}
            >
              <div className="marker-icon">🚛</div>
              <div className="marker-label">Xe giao hàng</div>
            </div>
            
            {/* Route line */}
            <svg className="route-svg" viewBox="0 0 100 100">
              <path
                d="M 30 20 Q 50 40 70 80"
                stroke="#007AFF"
                strokeWidth="2"
                fill="none"
                strokeDasharray="5,5"
                className="route-path"
              />
            </svg>
            
            {/* Delivery marker */}
            <div 
              className="map-marker delivery-marker"
              style={{
                top: '75%',
                left: '65%'
              }}
            >
              <div className="marker-icon">📍</div>
              <div className="marker-label">Điểm giao hàng</div>
            </div>
          </div>
        </div>
        
        {/* Location Details */}
        <div className="location-details">
          <div className="location-item-simple">
            <div className="location-header">
              <span className="location-emoji">🚛</span>
              <h4>Xe giao hàng</h4>
            </div>
            <div className="location-info-simple">
              <p><strong>Tài xế:</strong> {driverName}</p>
              <p><strong>Biển số:</strong> {vehiclePlate}</p>
              <p><strong>Vị trí:</strong> {vehicleLat.toFixed(6)}, {vehicleLng.toFixed(6)}</p>
            </div>
          </div>
          
          <div className="route-connector"></div>
          
          <div className="location-item-simple">
            <div className="location-header">
              <span className="location-emoji">📍</span>
              <h4>Điểm giao hàng</h4>
            </div>
            <div className="location-info-simple">
              <p><strong>Khách hàng:</strong> {customerName}</p>
              <p><strong>Địa chỉ:</strong> {deliveryAddress}</p>
              <p><strong>Tọa độ:</strong> {deliveryLat.toFixed(6)}, {deliveryLng.toFixed(6)}</p>
            </div>
          </div>
        </div>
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

export default SimpleMap;
