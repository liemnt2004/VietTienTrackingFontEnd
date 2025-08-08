import { apiService, AutoUpdateConfig, DeliveryOrder } from './api';
import LalamoveService from './lalamoveService';

// Taris vehicle plates - only these 2 use Taris API
const TARIS_VEHICLE_PLATES = ['60C52454', '60C63891'];
// Any other vehicle plate will use Lalamove API

// Update interval in milliseconds (20 seconds)
const UPDATE_INTERVAL = 20 * 1000;

// Store active auto-update configurations
const activeUpdates = new Map<string, AutoUpdateConfig>();

export class AutoUpdateService {
  /**
   * Check if vehicle uses Taris API
   */
  private static isTarisVehicle(vehiclePlate: string): boolean {
    return TARIS_VEHICLE_PLATES.includes(vehiclePlate);
  }

  /**
   * Check if vehicle uses Lalamove API (any vehicle not in Taris list)
   */
  private static isLalamoveVehicle(vehiclePlate: string): boolean {
    return !TARIS_VEHICLE_PLATES.includes(vehiclePlate);
  }

  /**
   * Check if order status allows tracking
   * Only SHIPPING status allows auto-update
   */
  private static shouldTrackStatus(statusCode: string): boolean {
    return statusCode.toUpperCase() === 'SHIPPING';
  }
  
  

  /**
   * Start auto-update for an order
   */
  static startAutoUpdate(order: DeliveryOrder): void {
    const { orderId, vehiclePlate, status } = order;

    console.log(`🚀 AutoUpdate: Attempting to start for order ${orderId}`);
    console.log(`📋 Order details:`, { orderId, vehiclePlate, status });

    // Determine provider based on vehicle plate
    const isTaris = this.isTarisVehicle(vehiclePlate);
    const isLalamove = this.isLalamoveVehicle(vehiclePlate);

    console.log(`🚛 Vehicle ${vehiclePlate} provider:`, isTaris ? 'Taris' : 'Lalamove');

    // Check if order status allows tracking
    if (!this.shouldTrackStatus(status)) {
      console.warn(`❌ Order ${orderId} status ${status} does not allow tracking (only SHIPPING allowed)`);
      return;
    }

    // Stop existing update if any
    this.stopAutoUpdate(orderId);

    console.log(`✅ Starting auto-update for order ${orderId} with vehicle ${vehiclePlate} (${isTaris ? 'Taris' : 'Lalamove'})`);

    // Create update function
    const updateFunction = async () => {
      try {
        // Get current order status first
        const currentOrder = await apiService.getOrderById(orderId);
        
        // Check if order is still in SHIPPING status
        if (!this.shouldTrackStatus(currentOrder.status)) {
          console.log(`Order ${orderId} status changed to ${currentOrder.status}, stopping auto-update`);
          this.stopAutoUpdate(orderId);
          return;
        }

        let lat: number, lng: number, timestamp: string, speed: number = 0, heading: number = 0;

        if (this.isTarisVehicle(vehiclePlate)) {
          // Use Taris API
          console.log(`📡 Using Taris API for vehicle ${vehiclePlate}`);
          const vehicleData = await apiService.findVehicleByPlate(vehiclePlate);

          if (!vehicleData) {
            console.log(`No Taris data found for vehicle ${vehiclePlate}`);
            return;
          }

          lat = vehicleData.latitude;
          lng = vehicleData.longitude;
          timestamp = vehicleData.trackTime;
          speed = vehicleData.speed;
          heading = vehicleData.direction;

        } else {
          // Use Lalamove API (this endpoint already updates the database)
          console.log(`🚚 Using Lalamove API for vehicle ${vehiclePlate}`);
          const lalamoveResponse = await LalamoveService.getTrackingData(orderId);

          if (!lalamoveResponse.success || !lalamoveResponse.data) {
            console.log(`❌ No Lalamove data found for order ${orderId}:`, lalamoveResponse.error);
            return;
          }

          console.log(`✅ Lalamove data received:`, lalamoveResponse.data);

          lat = lalamoveResponse.data.lat;
          lng = lalamoveResponse.data.lng;
          timestamp = lalamoveResponse.data.timestamp;
          speed = lalamoveResponse.data.speed || 0;
          heading = lalamoveResponse.data.heading || 0;

          // Note: Lalamove API endpoint already updates the database, so we skip the manual update
        }

        // Only update database for Taris vehicles (Lalamove endpoint already does this)
        if (this.isTarisVehicle(vehiclePlate)) {
          const updateResponse = await apiService.updateVehicleLocation(orderId, {
            vehicleLat: lat,
            vehicleLng: lng
          });
        }

        console.log(`✅ Auto-updated location for order ${orderId}:`, {
          lat,
          lng,
          timestamp,
          provider: this.isTarisVehicle(vehiclePlate) ? 'Taris' : 'Lalamove'
        });

        // Dispatch custom event for real-time UI updates
        console.log(`📡 Dispatching vehicleLocationUpdated event:`, {
          orderId, vehiclePlate, lat, lng
        });

        window.dispatchEvent(new CustomEvent('vehicleLocationUpdated', {
          detail: {
            orderId,
            vehiclePlate,
            lat,
            lng,
            timestamp,
            speed,
            heading
          }
        }));

        console.log(`🎯 Event dispatched successfully for vehicle ${vehiclePlate}`);

      } catch (error) {
        console.error(`Error updating location for order ${orderId}:`, error);
        
        // If error persists, we might want to stop auto-update
        // For now, just log and continue
      }
    };

    // Start interval
    const intervalId = setInterval(updateFunction, UPDATE_INTERVAL);

    // Store configuration
    const config: AutoUpdateConfig = {
      orderId,
      vehiclePlate,
      intervalId,
      isActive: true
    };

    activeUpdates.set(orderId, config);

    // Run first update immediately
    updateFunction();
  }

  /**
   * Stop auto-update for an order
   */
  static stopAutoUpdate(orderId: string): void {
    const config = activeUpdates.get(orderId);
    
    if (config && config.intervalId) {
      console.log(`Stopping auto-update for order ${orderId}`);
      clearInterval(config.intervalId);
      activeUpdates.delete(orderId);
    }
  }

  /**
   * Stop all auto-updates
   */
  static stopAllAutoUpdates(): void {
    console.log('Stopping all auto-updates');
    
    activeUpdates.forEach((config, orderId) => {
      if (config.intervalId) {
        clearInterval(config.intervalId);
      }
    });
    
    activeUpdates.clear();
  }

  /**
   * Get active auto-update configurations
   */
  static getActiveUpdates(): AutoUpdateConfig[] {
    return Array.from(activeUpdates.values());
  }

  /**
   * Check if order is being auto-updated
   */
  static isAutoUpdating(orderId: string): boolean {
    const config = activeUpdates.get(orderId);
    return config ? config.isActive : false;
  }

  /**
   * Initialize auto-update for order (call this when order detail page loads)
   */
  static async initializeForOrder(orderId: string): Promise<void> {
    try {
      const order = await apiService.getOrderById(orderId);
      this.startAutoUpdate(order);
    } catch (error) {
      console.error(`Failed to initialize auto-update for order ${orderId}:`, error);
    }
  }

  /**
   * Check and start auto-updates for all shipping orders with tracked vehicles
   */
  static async initializeAllTrackedOrders(): Promise<void> {
    // This would typically get all shipping orders from the backend
    // For now, we'll just handle individual orders as they're viewed
    console.log('Auto-update service initialized');
  }
}

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
  AutoUpdateService.stopAllAutoUpdates();
});

export default AutoUpdateService;
