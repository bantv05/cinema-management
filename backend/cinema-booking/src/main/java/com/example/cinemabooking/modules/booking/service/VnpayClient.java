package com.example.cinemabooking.modules.booking.service;

import com.example.cinemabooking.common.exception.ServiceUnavailableException;
import com.example.cinemabooking.modules.booking.config.VnpayProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class VnpayClient {

    public static final String SUCCESS_CODE = "00";

    private static final String VERSION = "2.1.0";
    private static final ZoneId VNPAY_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter VNPAY_TIME = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    private final VnpayProperties properties;

    // Dựng URL thanh toán VNPay với tham số sắp xếp theo TreeMap và chữ ký HMAC-SHA512
    public String buildPaymentUrl(String txnRef, BigDecimal amount, String orderInfo, String bankCode, String ipAddress,
                                  LocalDateTime createdAt, LocalDateTime expiresAt) {
        if (!properties.isConfigured()) {
            throw new ServiceUnavailableException("Thanh toán VNPay chưa được cấu hình");
        }
        Map<String, String> params = new TreeMap<>();
        params.put("vnp_Version", VERSION);
        params.put("vnp_Command", "pay");
        params.put("vnp_TmnCode", properties.tmnCode());
        params.put("vnp_Amount", toVnpayAmount(amount));
        params.put("vnp_CurrCode", "VND");
        params.put("vnp_TxnRef", txnRef);
        params.put("vnp_OrderInfo", orderInfo);
        params.put("vnp_OrderType", "other");
        params.put("vnp_Locale", "vn");
        params.put("vnp_ReturnUrl", properties.returnUrl());
        params.put("vnp_IpAddr", ipAddress);
        if (bankCode != null && !bankCode.isBlank()) {
            params.put("vnp_BankCode", bankCode);
        }
        params.put("vnp_CreateDate", formatTime(createdAt));
        params.put("vnp_ExpireDate", formatTime(expiresAt));

        String query = encode(params);
        return properties.payUrl() + "?" + query + "&vnp_SecureHash=" + hmacSha512(query);
    }

    public String buildPaymentUrl(String txnRef, BigDecimal amount, String orderInfo, String ipAddress,
                                  LocalDateTime createdAt, LocalDateTime expiresAt) {
        return buildPaymentUrl(txnRef, amount, orderInfo, null, ipAddress, createdAt, expiresAt);
    }

    // Xác thực chữ ký callback từ VNPay (dùng MessageDigest.isEqual để tránh timing attack)
    public boolean verifySignature(Map<String, String> callbackParams) {
        if (!properties.isConfigured()) {
            return false;
        }
        String receivedHash = callbackParams.get("vnp_SecureHash");
        if (receivedHash == null) {
            return false;
        }
        Map<String, String> fields = new TreeMap<>();
        callbackParams.forEach((key, value) -> {
            if (key.startsWith("vnp_") && !key.equals("vnp_SecureHash") && !key.equals("vnp_SecureHashType")
                    && value != null && !value.isEmpty()) {
                fields.put(key, value);
            }
        });
        byte[] expected = hmacSha512(encode(fields)).getBytes(StandardCharsets.US_ASCII);
        byte[] actual = receivedHash.toLowerCase().getBytes(StandardCharsets.US_ASCII);
        return MessageDigest.isEqual(expected, actual);
    }

    // VNPay yêu cầu số tiền nhân 100 (bỏ phần thập phân)
    public static String toVnpayAmount(BigDecimal amount) {
        return amount.movePointRight(2).toBigInteger().toString();
    }

    private String formatTime(LocalDateTime time) {
        return time.atZone(ZoneId.systemDefault()).withZoneSameInstant(VNPAY_ZONE).format(VNPAY_TIME);
    }

    private String encode(Map<String, String> sortedParams) {
        return sortedParams.entrySet().stream()
                .map(e -> URLEncoder.encode(e.getKey(), StandardCharsets.US_ASCII) + "="
                        + URLEncoder.encode(e.getValue(), StandardCharsets.US_ASCII))
                .collect(Collectors.joining("&"));
    }

    private String hmacSha512(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA512");
            mac.init(new SecretKeySpec(properties.hashSecret().getBytes(StandardCharsets.UTF_8), "HmacSHA512"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("HmacSHA512 khong kha dung", e);
        }
    }
}
