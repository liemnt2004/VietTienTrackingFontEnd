const API_BASE_URL = "https://api.wanrenbuffet.online/api"; // Production: direct call

console.log("🔧 API URL:", API_BASE_URL);
console.log("🔧 Environment:", import.meta.env.DEV ? "development" : "production");

// Define status type for better type safety
export type OrderStatusCode = "CONFIRMED" | "SHIPPING" | "DELIVERED" | "CANCELLED";

// Types for API responses
export interface DeliveryOrder {
   orderId: string;
   customerId: string;
   customerName: string;
   customerPhone: string;
   deliveryAddress: string;
   deliveryLat: number;
   deliveryLng: number;
   driverName: string;
   driverPhone: string;
   vehiclePlate: string;
   vehicleLat: number;
   vehicleLng: number;
   status: string;
   createdAt: string;
   updatedAt: string;
}

export interface TarisTrackingItem {
   name: string;
   imei: string;
   trackTime: string;
   latitude: number;
   longitude: number;
   direction: number;
   status: number;
   speed: number;
   distance: number;
   address: string;
   ignition: boolean;
}

export interface TarisTrackingResponse {
   items: TarisTrackingItem[];
}

export interface OrderStatus {
   code: string;
   displayName: string;
}

export const getStatusDisplay = (statusCode: string): string => {
   const statusMap: Record<OrderStatusCode, string> = {
      CONFIRMED: "Đã xác nhận",
      SHIPPING: "Đang giao hàng",
      DELIVERED: "Đã giao thành công",
      CANCELLED: "Đã hủy",
   };

   return statusCode in statusMap ? statusMap[statusCode as OrderStatusCode] : statusCode;
};

export interface VehicleLocationUpdateRequest {
   vehicleLat: number;
   vehicleLng: number;
}

export interface VehicleLocationResponse {
   orderId: string;
   vehicleLat: number;
   vehicleLng: number;
   updatedAt: string;
   message?: string;
}

export interface ApiError {
   error: string;
}

export interface TarisTrackingData {
   vehiclePlate: string;
   lat: number;
   lng: number;
   timestamp: string;
   speed?: number;
   heading?: number;
}

export interface AutoUpdateConfig {
   orderId: string;
   vehiclePlate: string;
   intervalId?: number;
   isActive: boolean;
}

// Check if we're in Zalo Mini App environment
const isZaloMiniApp = () => {
   return (typeof window !== "undefined" && (window as any).ZaloJavaScriptInterface !== undefined) || navigator.userAgent.includes("ZaloTheme");
};

// Zalo API request helper
const zaloRequest = async <T>(
   endpoint: string,
   options: {
      method?: "GET" | "POST" | "PUT" | "DELETE";
      data?: any;
   } = {}
): Promise<T> => {
   return new Promise((resolve, reject) => {
      const { zalo } = window as any;

      if (!zalo || !zalo.request) {
         reject(new Error("Zalo SDK not available"));
         return;
      }

      const url = `${API_BASE_URL}${endpoint}`;
      console.log("🚀 Zalo Request:", options.method || "GET", url);

      zalo.request({
         url,
         method: options.method || "GET",
         data: options.data || {},
         header: {
            "Content-Type": "application/json",
            Accept: "application/json",
         },
         success: (res: any) => {
            console.log("✅ Zalo Success:", res);
            resolve(res.data);
         },
         fail: (error: any) => {
            console.error("❌ Zalo Error:", error);
            reject(new Error(error.errMsg || "Zalo request failed"));
         },
      });
   });
};

// Fallback fetch request
const fetchRequest = async <T>(endpoint: string, options: RequestInit = {}): Promise<T> => {
   const url = `${API_BASE_URL}${endpoint}`;
   console.log("🌐 Fetch Request:", options.method || "GET", url);

   try {
      const response = await fetch(url, {
         ...options,
         headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            ...options.headers,
         },
         mode: "cors",
      });

      if (!response.ok) {
         throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log("✅ Fetch Success:", data);
      return data;
   } catch (error) {
      console.error("❌ Fetch Error:", error);
      throw error;
   }
};

// XMLHttpRequest fallback (for debugging)
const xmlHttpRequest = async <T>(endpoint: string, options: RequestInit = {}): Promise<T> => {
   const url = `${API_BASE_URL}${endpoint}`;
   console.log("📡 XMLHttp Request:", options.method || "GET", url);

   return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      xhr.open(options.method || "GET", url, true);
      xhr.setRequestHeader("Content-Type", "application/json");
      xhr.setRequestHeader("Accept", "application/json");

      xhr.onreadystatechange = function () {
         if (xhr.readyState === 4) {
            if (xhr.status >= 200 && xhr.status < 300) {
               try {
                  const data = JSON.parse(xhr.responseText);
                  console.log("✅ XMLHttp Success:", data);
                  resolve(data);
               } catch (e) {
                  console.log("📄 Non-JSON response:", xhr.responseText);
                  resolve(xhr.responseText as any);
               }
            } else {
               console.error("❌ XMLHttp Error:", xhr.status, xhr.statusText);
               reject(new Error(`HTTP ${xhr.status}: ${xhr.statusText}`));
            }
         }
      };

      xhr.onerror = function () {
         console.error("❌ XMLHttp Network Error");
         reject(new Error("Network error"));
      };

      xhr.ontimeout = function () {
         console.error("⏰ XMLHttp Timeout");
         reject(new Error("Request timeout"));
      };

      xhr.timeout = 15000;

      let body: string | null = null;
      if (options.body) {
         body = typeof options.body === "string" ? options.body : JSON.stringify(options.body);
      }

      xhr.send(body);
   });
};

// Smart API request with multiple fallbacks
const apiRequest = async <T>(
   endpoint: string,
   options: {
      method?: "GET" | "POST" | "PUT" | "DELETE";
      body?: any;
   } = {}
): Promise<T> => {
   const requestOptions = {
      method: options.method || "GET",
      data: options.body, // For Zalo request
      body: options.body ? JSON.stringify(options.body) : undefined, // For fetch
   };

   // Try Zalo request first if in Zalo Mini App
   if (isZaloMiniApp()) {
      try {
         console.log("🎯 Trying Zalo request...");
         return await zaloRequest<T>(endpoint, requestOptions);
      } catch (error) {
         console.warn("⚠️ Zalo request failed, trying fetch...", error);
      }
   }

   // Try fetch as fallback
   try {
      console.log("🎯 Trying fetch request...");
      return await fetchRequest<T>(endpoint, requestOptions);
   } catch (error) {
      console.warn("⚠️ Fetch failed, trying XMLHttpRequest...", error);
   }

   // Final fallback to XMLHttpRequest
   try {
      console.log("🎯 Trying XMLHttpRequest...");
      return await xmlHttpRequest<T>(endpoint, requestOptions);
   } catch (error) {
      console.error("💥 All request methods failed:", error);
      throw error;
   }
};

export const apiService = {
   /**
    * Get order details by order ID
    */
   getOrderById: async (orderId: string): Promise<DeliveryOrder> => {
      try {
         console.log("📋 Getting order by ID:", orderId);

         // Try new Zalo endpoint first
         const response = await apiRequest<any>(`/zalo/order/${orderId}`);

         if (response.success && response.data) {
            const order = response.data;
            return {
               orderId: order.orderId,
               customerId: order.customerId || "",
               customerName: order.customerName,
               customerPhone: order.customerPhone,
               deliveryAddress: order.deliveryLocation?.address || order.deliveryAddress,
               deliveryLat: order.deliveryLocation?.lat || order.deliveryLat,
               deliveryLng: order.deliveryLocation?.lng || order.deliveryLng,
               driverName: order.driver?.name || order.driverName,
               driverPhone: order.driver?.phone || order.driverPhone,
               vehiclePlate: order.driver?.vehiclePlate || order.vehiclePlate,
               vehicleLat: response.tracking?.vehicleLocation?.lat || order.vehicleLat,
               vehicleLng: response.tracking?.vehicleLocation?.lng || order.vehicleLng,
               status: order.status,
               createdAt: order.createdAt,
               updatedAt: order.updatedAt,
            };
         } else {
            throw new Error(response.error || "Failed to get order data");
         }
      } catch (error) {
         console.warn("⚠️ Zalo endpoint failed, trying fallback:", error);
         // Fallback to original endpoint
         return apiRequest<DeliveryOrder>(`/${orderId}`);
      }
   },

   /**
    * Update vehicle location for an order
    */
   updateVehicleLocation: async (orderId: string, location: VehicleLocationUpdateRequest): Promise<VehicleLocationResponse> => {
      return apiRequest<VehicleLocationResponse>(`/${orderId}/location`, {
         method: "PUT",
         body: location,
      });
   },

   /**
    * Get current vehicle location for an order
    */
   getVehicleLocation: async (orderId: string): Promise<VehicleLocationResponse> => {
      return apiRequest<VehicleLocationResponse>(`/${orderId}/location`);
   },

   /**
    * Check if order exists and is trackable
    */
   checkOrderStatus: async (
      orderId: string
   ): Promise<{
      exists: boolean;
      trackable: boolean;
      status?: string;
   }> => {
      try {
         const order = await apiService.getOrderById(orderId);
         return {
            exists: true,
            trackable: ["SHIPPING", "DELIVERED"].includes(order.status),
            status: getStatusDisplay(order.status),
         };
      } catch (error) {
         return {
            exists: false,
            trackable: false,
         };
      }
   },

   /**
    * Get Taris tracking data
    */
   getTarisTrackingData: async (): Promise<TarisTrackingResponse> => {
      try {
         console.log("📡 Fetching Taris tracking data...");
         return await apiRequest<TarisTrackingResponse>("/tracking-taris");
      } catch (error) {
         console.error("❌ Error fetching Taris tracking data:", error);
         throw error;
      }
   },

   /**
    * Find vehicle by plate number from Taris data
    */
   findVehicleByPlate: async (vehiclePlate: string): Promise<TarisTrackingItem | null> => {
      try {
         const trackingData = await apiService.getTarisTrackingData();
         const vehicle = trackingData.items.find((item) => item.name === vehiclePlate);
         return vehicle || null;
      } catch (error) {
         console.error("❌ Error finding vehicle:", error);
         return null;
      }
   },

   /**
    * Start real-time tracking for vehicle
    */
   startRealTimeTracking: (vehiclePlate: string, orderStatus: string, onUpdate: (vehicle: TarisTrackingItem | null) => void): (() => void) => {
      let intervalId: number | null = null;

      const updateVehicleLocation = async () => {
         if (orderStatus === "DELIVERED") {
            if (intervalId) {
               clearInterval(intervalId);
               intervalId = null;
            }
            return;
         }

         try {
            const vehicle = await apiService.findVehicleByPlate(vehiclePlate);
            onUpdate(vehicle);
         } catch (error) {
            console.error("❌ Error updating vehicle location:", error);
            onUpdate(null);
         }
      };

      updateVehicleLocation();
      intervalId = setInterval(updateVehicleLocation, 30000);

      return () => {
         if (intervalId) {
            clearInterval(intervalId);
            intervalId = null;
         }
      };
   },

   /**
    * Get order tracking data with error handling
    */
   getOrderTracking: async (
      orderId: string
   ): Promise<{
      order?: DeliveryOrder;
      vehicleLocation?: VehicleLocationResponse;
      error?: string;
   }> => {
      try {
         const order = await apiService.getOrderById(orderId);

         if (["SHIPPING", "DELIVERED"].includes(order.status)) {
            try {
               const vehicleLocation = await apiService.getVehicleLocation(orderId);
               return { order, vehicleLocation };
            } catch (locationError) {
               console.warn("⚠️ Failed to get vehicle location:", locationError);
               return { order };
            }
         }

         return { order };
      } catch (error) {
         const errorMessage = error instanceof Error ? error.message : "Không thể tải thông tin đơn hàng";
         return { error: errorMessage };
      }
   },

   /**
    * Check if vehicle uses Taris or Lalamove
    */
   getShippingProvider: (vehiclePlate: string): "taris" | "lalamove" => {
      const TARIS_PLATES = ["60C52454", "60C63891"];
      return TARIS_PLATES.includes(vehiclePlate) ? "taris" : "lalamove";
   },
};
