// Lalamove API service for tracking orders

export interface LalamoveTrackingData {
  orderId: string;
  vehiclePlate: string;
  lat: number;
  lng: number;
  timestamp: string;
  speed?: number;
  heading?: number;
  status: string;
  driverName?: string;
  driverPhone?: string;
}

export interface LalamoveTrackingResponse {
  success: boolean;
  data?: LalamoveTrackingData;
  error?: string;
}

export class LalamoveService {
  private static readonly BASE_URL = process.env.REACT_APP_LALAMOVE_API_URL || 'https://api.lalamove.com';
  private static readonly API_KEY = process.env.REACT_APP_LALAMOVE_API_KEY;

  /**
   * Get tracking data for Lalamove order from your backend
   */
  static async getTrackingData(orderId: string): Promise<LalamoveTrackingResponse> {
    try {
      console.log(`🚚 Lalamove: Fetching tracking data for order ${orderId}`);

      // Call your backend API that connects to Lalamove
      const response = await fetch(`/api/lalamove-driver/${orderId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Lalamove API Error: ${response.status} ${response.statusText}`);
      }

      const apiData = await response.json();
      console.log(`✅ Lalamove: Raw API response:`, apiData);

      // Transform the API response to our format
      if (apiData.data && apiData.data.coordinates) {
        const transformedData: LalamoveTrackingData = {
          orderId,
          vehiclePlate: apiData.data.plateNumber || 'Unknown',
          lat: parseFloat(apiData.data.coordinates.lat),
          lng: parseFloat(apiData.data.coordinates.lng),
          timestamp: apiData.data.coordinates.updatedAt || new Date().toISOString(),
          speed: 0, // Lalamove doesn't provide speed
          heading: 0, // Lalamove doesn't provide heading
          status: 'SHIPPING',
          driverName: apiData.data.name,
          driverPhone: apiData.data.phone
        };

        console.log(`✅ Lalamove: Transformed data:`, transformedData);

        return {
          success: true,
          data: transformedData
        };
      } else {
        throw new Error('Invalid Lalamove API response format');
      }

    } catch (error) {
      console.error(`❌ Lalamove: Error fetching tracking data:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get vehicle location by plate number (for Lalamove orders)
   */
  static async getVehicleLocation(vehiclePlate: string): Promise<LalamoveTrackingResponse> {
    try {
      console.log(`🚚 Lalamove: Fetching vehicle location for plate ${vehiclePlate}`);
      
      // For now, simulate API call - replace with actual Lalamove API
      const response = await fetch(`/api/lalamove/vehicle/${vehiclePlate}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.API_KEY}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Lalamove API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log(`✅ Lalamove: Received vehicle location:`, data);

      return {
        success: true,
        data: data
      };

    } catch (error) {
      console.error(`❌ Lalamove: Error fetching vehicle location:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }


}

export default LalamoveService;
