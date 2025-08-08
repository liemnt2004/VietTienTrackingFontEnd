// hooks/useOrderParams.ts
import { useParams, useNavigate, useLocation } from "react-router-dom"; // THAY ĐỔI: Thêm useLocation
import { useMemo, useEffect } from "react";

interface OrderParams extends Record<string, string | undefined> {
    orderId?: string;
}

interface ProcessedOrderParams {
    orderId: string | null;
    rawOrderId: string | undefined;
    cleanedOrderId: string | null;
    isValidOrderId: boolean;
    shouldRedirect: boolean;
}

export const useOrderParams = (): ProcessedOrderParams => {
    const { orderId: rawParamFromPath } = useParams<OrderParams>();
    const navigate = useNavigate();
    const location = useLocation(); // MỚI: Lấy thông tin location

    const processedParams = useMemo(() => {
        // MỚI: Ghép param từ path và hash lại để có ID đầy đủ
        const hashValue = location.hash.startsWith('#') ? location.hash.substring(1) : location.hash;
        const fullRawOrderId = rawParamFromPath + (hashValue ? '#' + hashValue : '');

        console.log('🔍 Full raw orderId from URL:', JSON.stringify(fullRawOrderId));

        if (!fullRawOrderId) {
            return {
                orderId: null,
                rawOrderId: fullRawOrderId,
                cleanedOrderId: null,
                isValidOrderId: false,
                shouldRedirect: false
            };
        }

        // Decode URL first
        let decodedOrderId;
        try {
            decodedOrderId = decodeURIComponent(fullRawOrderId);
            console.log('🔄 URL decoded:', JSON.stringify(decodedOrderId));
        } catch (e) {
            console.log('⚠️ Decode failed, using raw:', fullRawOrderId);
            decodedOrderId = fullRawOrderId;
        }

        // Comprehensive cleaning function (giữ nguyên)
        const cleanOrderId = (id: string): string => {
            console.log(`🧹 Starting to clean: "${id}"`);
            const parts = id.trim().split('#');
            console.log(`🔨 Split by # parts:`, parts);

            let result = '';

            if (parts.length === 1) {
                result = parts[0].replace(/\s+/g, '').toUpperCase();
                console.log(`📝 No # found, removing spaces: "${result}"`);
            } else if (parts.length >= 2) {
                const prefix = parts[0].trim();
                const suffix = parts.slice(1).join('').trim(); // Ghép tất cả các phần sau dấu #
                result = (prefix + suffix).replace(/\s+/g, '').toUpperCase();
                console.log(`🔧 Found #, joining: "${prefix}" + "${suffix}" = "${result}"`);
            }

            console.log(`🎯 Final cleaned result: "${result}"`);
            return result;
        };

        const cleaned = cleanOrderId(decodedOrderId);
        // THAY ĐỔI: So sánh với fullRawOrderId thay vì rawParamFromPath
        const shouldRedirect = fullRawOrderId !== cleaned && cleaned.length > 0;

        console.log('✅ Final processed params:', {
            original: fullRawOrderId,
            decoded: decodedOrderId,
            cleaned: cleaned,
            shouldRedirect,
            isValid: cleaned.length > 0
        });

        return {
            orderId: cleaned || null,
            rawOrderId: fullRawOrderId,
            cleanedOrderId: cleaned,
            isValidOrderId: cleaned.length > 0,
            shouldRedirect
        };
    }, [rawParamFromPath, location.hash]); // THAY ĐỔI: Thêm dependency

    // Auto-redirect logic (giữ nguyên)
    useEffect(() => {
        if (processedParams.shouldRedirect && processedParams.cleanedOrderId) {
            console.log(`Redirecting from "${processedParams.rawOrderId}" to "${processedParams.cleanedOrderId}"`);
            navigate(`/order/${processedParams.cleanedOrderId}`, { replace: true });
        }
    }, [processedParams.shouldRedirect, processedParams.cleanedOrderId, navigate]);

    return processedParams;
};

// Các hook còn lại giữ nguyên
export const useCleanOrderId = (): string | null => {
    const { orderId } = useOrderParams();
    return orderId;
};

export const useCleanOrderIdWithRedirect = (): {
    orderId: string | null;
    isLoading: boolean;
} => {
    const params = useOrderParams();

    return {
        orderId: params.orderId,
        isLoading: params.shouldRedirect
    };
};