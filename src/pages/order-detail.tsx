import React, { useState, useEffect } from "react";
import { Page, Button, Box, Text } from "zmp-ui";
import { useNavigate } from "react-router-dom";
import TrackingMap from "../components/TrackingMap";
import {apiService, DeliveryOrder, getStatusDisplay} from "../services/api";
import AutoUpdateService from "../services/autoUpdateService";
import logoImage from '../static/images/viettienplastic-logo.png';
import { useCleanOrderIdWithRedirect } from "../hooks/useOrderParams"; // Import enhanced custom hook

const OrderDetailPage: React.FunctionComponent = () => {
    // Use enhanced custom hook with auto-redirect
    const { orderId, isLoading: isRedirecting } = useCleanOrderIdWithRedirect();
    const navigate = useNavigate();
    const [orderData, setOrderData] = useState<DeliveryOrder | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [isDarkMode, setIsDarkMode] = useState(false);




    // Detect system theme preference
    useEffect(() => {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        setIsDarkMode(mediaQuery.matches);

        const handleChange = (e: MediaQueryListEvent) => {
            setIsDarkMode(e.matches);
        };

        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
    }, []);

    // Load order data - orderId is already cleaned and redirected
    useEffect(() => {
        // Don't load data if we're in the middle of redirecting
        if (isRedirecting) {
            return;
        }

        const loadOrderData = async () => {
            if (!orderId) {
                setError("Không tìm thấy mã đơn hàng");
                setLoading(false);
                return;
            }

            setLoading(true);
            setError(null);

            try {
                // orderId is already fully cleaned and normalized
                console.log('🚀 Making API call with orderId:', orderId);
                const result = await apiService.getOrderTracking(orderId);
                console.log('📡 API Result for cleaned orderId:', orderId, result);

                if (result.error) {
                    console.error('❌ API returned error:', result.error);
                    setError(result.error);
                } else if (result.order) {
                    console.log('✅ Order found:', result.order);
                    console.log('📊 Order Status:', result.order.status);
                    setOrderData(result.order);

                    // Start auto-update if conditions are met
                    AutoUpdateService.startAutoUpdate(result.order);
                } else {
                    console.warn('⚠️ No order found in API response');
                    setError("Không tìm thấy đơn hàng với mã này");
                }
            } catch (err) {
                console.error('💥 API Error:', err);
                setError("Không thể kết nối đến server. Vui lòng thử lại sau.");
            } finally {
                setLoading(false);
            }
        };

        loadOrderData();
    }, [orderId, navigate, isRedirecting]);

    // Listen for real-time vehicle location updates
    useEffect(() => {
        const handleVehicleLocationUpdate = (event: CustomEvent) => {
            const { orderId: updatedOrderId, lat, lng, timestamp } = event.detail;

            if (updatedOrderId === orderId && orderData) {
                console.log('Real-time location update received:', { lat, lng, timestamp });

                setOrderData(prevData => {
                    if (!prevData) return prevData;

                    return {
                        ...prevData,
                        vehicleLat: lat,
                        vehicleLng: lng,
                        updatedAt: timestamp
                    };
                });
            }
        };

        window.addEventListener('vehicleLocationUpdated', handleVehicleLocationUpdate as EventListener);

        return () => {
            window.removeEventListener('vehicleLocationUpdated', handleVehicleLocationUpdate as EventListener);
        };
    }, [orderId, orderData]);

    // Cleanup auto-update on component unmount
    useEffect(() => {
        return () => {
            if (orderId) {
                AutoUpdateService.stopAutoUpdate(orderId);
            }
        };
    }, [orderId]);

    const getStatusColor = (statusCode: string) => {
        switch (statusCode.toUpperCase()) {
            case 'CONFIRMED': return '#ff9500';
            case 'SHIPPING': return '#007aff';
            case 'DELIVERED': return '#34c759';
            case 'CANCELLED': return '#ff3b30';
            default: return '#8e8e93';
        }
    };

    // Check if order can show map (SHIPPING or DELIVERED)
    const canShowMap = (statusCode: string) => {
        return ['SHIPPING', 'DELIVERED'].includes(statusCode.toUpperCase());
    };



    if (loading || isRedirecting) {
        const loadingText = isRedirecting
            ? "Đang chuyển hướng..."
            : "Đang tải thông tin đơn hàng...";

        return (
            <Page className={`page-with-gradient ${isDarkMode ? 'dark-mode' : 'light-mode'}`}>
                <div className="container">
                    <div className="loading-card">
                        <Text className="loading-text">{loadingText}</Text>
                    </div>
                </div>
            </Page>
        );
    }

    if (!orderData) {
        return (
            <Page className={`page-with-gradient ${isDarkMode ? 'dark-mode' : 'light-mode'}`}>
                <div className="container">
                    <div className="error-card">
                        <Text className="error-text">{error || "Không tìm thấy đơn hàng"}</Text>
                        <Button
                            fullWidth
                            variant="primary"
                            onClick={() => navigate('/')}
                            className="ios-search-button"
                            style={{ marginTop: '16px' }}
                        >
                            Quay lại tìm kiếm
                        </Button>
                    </div>
                </div>
            </Page>
        );
    }

    return (
        <Page className={`page-with-gradient ${isDarkMode ? 'dark-mode' : 'light-mode'}`}>
            <div className="container">
                {/* Header Section with Logo */}
                <div className="header-card">
                    <Box
                        flex
                        flexDirection="column"
                        alignItems="center"
                    >
                        <img
                            src={logoImage}
                            alt="Việt Tiến Plastic Logo"
                            className="company-logo mb-3"
                        />
                        <Text.Title size="large" className="text-center text-white header-title">
                            Chi tiết đơn hàng
                        </Text.Title>
                        <Text size="small" className="text-center text-white-70 company-subtitle">
                            Nhựa Việt Tiến
                        </Text>
                    </Box>
                </div>

                {/* Order Details Card */}
                <div className="order-details-card">
                    <div className="order-header">
                        <Text.Title sizes="medium" className="order-title">
                            Đơn hàng #{orderData.orderId}
                        </Text.Title>
                        <div
                            className="status-badge"
                            style={{ backgroundColor: getStatusColor(orderData.status) }}
                        >
                            <Text className="status-text">
                                {getStatusDisplay(orderData.status)}
                            </Text>
                        </div>
                    </div>

                    <div className="order-content">
                        {/* Basic Order Info */}
                        <div className="info-section">
                            <Text className="section-title">Thông tin đơn hàng</Text>
                            <div className="info-grid">
                                <div className="info-item">
                                    <Text className="info-label">Mã đơn hàng:</Text>
                                    <Text className="info-value">{orderData.orderId}</Text>
                                </div>
                            </div>
                        </div>

                        {/* Customer Info */}
                        <div className="info-section">
                            <Text className="section-title">Thông tin khách hàng</Text>
                            <div className="info-grid">
                                <div className="info-item">
                                    <Text className="info-label">Tên khách hàng:</Text>
                                    <Text className="info-value">{orderData.customerName}</Text>
                                </div>
                                <div className="info-item">
                                    <Text className="info-label">Số điện thoại:</Text>
                                    <Text className="info-value">{orderData.customerPhone}</Text>
                                </div>
                                <div className="info-item full-width">
                                    <Text className="info-label">Địa chỉ giao hàng:</Text>
                                    <Text className="info-value">{orderData.deliveryAddress}</Text>
                                </div>
                            </div>
                        </div>

                        {/* Driver Info */}
                        <div className="info-section">
                            <Text className="section-title">Thông tin tài xế</Text>
                            <div className="info-grid">
                                <div className="info-item">
                                    <Text className="info-label">Tên tài xế:</Text>
                                    <Text className="info-value">{orderData.driverName}</Text>
                                </div>
                                <div className="info-item">
                                    <Text className="info-label">Số điện thoại:</Text>
                                    <Text className="info-value">{orderData.driverPhone}</Text>
                                </div>
                                <div className="info-item">
                                    <Text className="info-label">Biển số xe:</Text>
                                    <Text className="info-value">{orderData.vehiclePlate}</Text>
                                </div>
                            </div>
                        </div>

                        {/* Map Section - Only show if status allows (SHIPPING or DELIVERED) */}
                        {canShowMap(orderData.status) ? (
                            <div className="info-section">
                                <TrackingMap
                                    deliveryLat={orderData.deliveryLat}
                                    deliveryLng={orderData.deliveryLng}
                                    vehicleLat={orderData.vehicleLat}
                                    vehicleLng={orderData.vehicleLng}
                                    customerName={orderData.customerName}
                                    driverName={orderData.driverName}
                                    vehiclePlate={orderData.vehiclePlate}
                                    deliveryAddress={orderData.deliveryAddress}
                                />
                            </div>
                        ) : (
                            <div className="info-section">
                                <div className="map-unavailable">
                                    <Text className="map-unavailable-text">
                                        {orderData.status === 'CONFIRMED'
                                            ? 'Bản đồ sẽ hiển thị khi đơn hàng bắt đầu giao'
                                            : 'Bản đồ không khả dụng cho trạng thái này'
                                        }
                                    </Text>
                                </div>
                            </div>
                        )}

                        {/* Action Buttons */}
                        <div className="action-buttons">
                            <Button
                                fullWidth
                                variant="secondary"
                                onClick={() => navigate('/')}
                                className="ios-nav-button"
                                style={{ marginTop: '12px' }}
                            >
                                Quay lại trang chủ
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </Page>
    );
};

export default OrderDetailPage;