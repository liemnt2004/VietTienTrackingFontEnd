import React, { useState, useEffect } from "react";
import { Page, Input, Button, Box, Text } from "zmp-ui";
import { useNavigate } from "react-router-dom";
import logoImage from '../static/images/viettienplastic-logo.png';
const HomePage: React.FunctionComponent = () => {
    const [invoiceCode, setInvoiceCode] = useState("");
    const [searchResult, setSearchResult] = useState<string | null>(null);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const navigate = useNavigate();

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

    const handleSearch = async () => {
        if (!invoiceCode.trim()) {
            setError("Vui lòng nhập mã đơn hàng");
            return;
        }

        setLoading(true);
        setError(null);
        setSearchResult(null);

        try {
            // Simulate API call
            await new Promise(resolve => setTimeout(resolve, 1500));

            if (invoiceCode.toUpperCase() != "") {
                // Navigate directly to order detail page
                navigate(`/order/${invoiceCode.toUpperCase().trim().replace(/\s*#\s*/g, '')}`);
            } else {
                setError("Không tìm thấy đơn hàng với mã này");
            }
        } catch (err) {
            setError("Có lỗi xảy ra khi tìm kiếm đơn hàng");
        } finally {
            setLoading(false);
        }
    };

    const handleClear = () => {
        setInvoiceCode("");
        setSearchResult(null);
        setError(null);
    };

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
                            Theo dõi đơn hàng
                        </Text.Title>
                        <Text size="small" className="text-center text-white-70 company-subtitle">
                            Nhựa Việt Tiến
                        </Text>
                    </Box>
                </div>

                {/* Search Card */}
                <div className="search-card">
                    <Text.Title size="normal"  className="mb-4 text-center search-title">
                        Tìm kiếm đơn hàng
                    </Text.Title>

                    <Box mb={2}>
                        <Text size="small" className="input-label">Mã đơn hàng</Text>
                    </Box>
                    <Input
                        type="text"
                        placeholder="Nhập mã đơn hàng"
                        value={invoiceCode}
                        onChange={(e) => setInvoiceCode(e.target.value)}
                        clearable
                        onClick={handleClear}
                        className="modern-input mb-4"
                    />


                    <Box flex flexDirection="row" className="gap-3 mb-3">
                        <Button
                            fullWidth
                            variant="primary"
                            onClick={handleSearch}
                            disabled={!invoiceCode.trim() || loading}
                            className="ios-search-button"
                        >
                            {loading ? "Đang tìm..." : "Tìm kiếm đơn hàng"}
                        </Button>

                        <Button
                            variant="secondary"
                            onClick={handleClear}
                            className="ios-clear-button"
                        >
                            Xóa
                        </Button>
                    </Box>

                    {error && (
                        <div className="error-card">
                            <Text className="error-text">{error}</Text>
                        </div>
                    )}

                    {searchResult && (
                        <div className="ios-result-card">
                            <Text className="result-text">{searchResult}</Text>
                        </div>
                    )}
                </div>
            </div>
        </Page>
    );
};

export default HomePage;