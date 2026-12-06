package com.example.cinemabooking.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.EnumMap;
import java.util.Map;

@Slf4j
@Service
public class EmailService {

    private static final String QR_CONTENT_ID = "qrCodeImage";

    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String mailFrom;

    // Gửi email vé kèm mã QR bất đồng bộ; dùng inline CID thay cho base64 để Gmail hiển thị được ảnh
    @Async
    public void sendTicketEmailFull(
            String toEmail,
            String customerName,
            String ticketCode,
            String movieName,
            String cinema,
            String room,
            String showtime,
            String seats,
            String totalPrice,
            String qrContent) {
        try {
            if (toEmail == null || toEmail.isBlank()) {
                log.info("Khách hàng không có email, bỏ qua gửi vé điện tử cho mã vé: {}", ticketCode);
                return;
            }

            String qrPayload = (qrContent != null && !qrContent.isBlank()) ? qrContent : ticketCode;
            byte[] qrBytes = generateQrBytes(qrPayload);

            String htmlContent = loadTemplateHtml();

            String imgSrc = (qrBytes != null && qrBytes.length > 0) ? ("cid:" + QR_CONTENT_ID) : "";
            htmlContent = htmlContent
                    .replace("{{ customerName }}", escapeHtml(customerName != null ? customerName : "Quý khách"))
                    .replace("{{ ticketCode }}", escapeHtml(ticketCode != null ? ticketCode : ""))
                    .replace("{{ movieName }}", escapeHtml(movieName != null ? movieName : "Phim chiếu rạp"))
                    .replace("{{ cinema }}", escapeHtml(cinema != null ? cinema : "Cinemê Cinema"))
                    .replace("{{ room }}", escapeHtml(room != null ? room : "Phòng chiếu"))
                    .replace("{{ showtime }}", escapeHtml(showtime != null ? showtime : "--"))
                    .replace("{{ seats }}", escapeHtml(seats != null ? seats : "--"))
                    .replace("{{ totalPrice }}", escapeHtml(totalPrice != null ? totalPrice : "0 VNĐ"))
                    .replace("{{ img }}", imgSrc);

            if (mailSender == null) {
                log.info("[EmailService] Đã khởi tạo hoàn tất email vé điện tử cho {} (Vé: {}). JavaMailSender đang ở chế độ giả lập (Mock).",
                        toEmail, ticketCode);
                return;
            }

            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(
                    message,
                    MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED,
                    StandardCharsets.UTF_8.name()
            );

            String sender = (mailFrom != null && !mailFrom.isBlank()) ? mailFrom : "no-reply@cineme.vn";
            helper.setFrom(sender, "Cinemê Cinema");
            helper.setTo(toEmail);
            helper.setSubject("[Cinemê] Xác Nhận Vé Điện Tử Xem Phim - Mã Vé: " + ticketCode);
            helper.setText(htmlContent, true);

            if (qrBytes != null && qrBytes.length > 0) {
                helper.addInline(QR_CONTENT_ID, new ByteArrayResource(qrBytes), "image/png");
            }

            mailSender.send(message);
            log.info("[EmailService] Đã gửi thành công email vé xem phim có mã QR (CID inline) tới email {} cho đơn vé {}", toEmail, ticketCode);

        } catch (Exception e) {
            log.error("[EmailService] Lỗi khi tạo hoặc gửi email vé cho đơn {}: {}", ticketCode, e.getMessage(), e);
        }
    }

    public byte[] generateQrBytes(String content) {
        try {
            String safeContent = (content != null && !content.isBlank()) ? content : "CINEME-TICKET";
            Map<EncodeHintType, Object> hints = new EnumMap<>(EncodeHintType.class);
            hints.put(EncodeHintType.CHARACTER_SET, StandardCharsets.UTF_8.name());
            hints.put(EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.M);
            hints.put(EncodeHintType.MARGIN, 1);

            QRCodeWriter qrCodeWriter = new QRCodeWriter();
            BitMatrix bitMatrix = qrCodeWriter.encode(safeContent, BarcodeFormat.QR_CODE, 240, 240, hints);

            ByteArrayOutputStream pngOutputStream = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(bitMatrix, "PNG", pngOutputStream);
            return pngOutputStream.toByteArray();
        } catch (Exception e) {
            log.error("[EmailService] Không thể sinh mã QR ZXing cho nội dung '{}': {}", content, e.getMessage(), e);
            return null;
        }
    }

    public String generateQrBase64(String content) {
        byte[] pngData = generateQrBytes(content);
        if (pngData != null && pngData.length > 0) {
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(pngData);
        }
        return "";
    }

    private String loadTemplateHtml() {
        try {
            ClassPathResource resource = new ClassPathResource("templates/ticket-template.html");
            try (InputStream is = resource.getInputStream()) {
                return new String(is.readAllBytes(), StandardCharsets.UTF_8);
            }
        } catch (Exception e) {
            log.warn("[EmailService] Không tìm thấy file ticket-template.html, dùng fallback template: {}", e.getMessage());
            return "<html><body><h2>Cinemê - Vé Điện Tử</h2><p>Mã vé: {{ ticketCode }}</p><p>Phim: {{ movieName }}</p><p>Suất chiếu: {{ showtime }}</p><p>Ghế: {{ seats }}</p><img src='{{ img }}'/></body></html>";
        }
    }

    private String escapeHtml(String input) {
        if (input == null) return "";
        return input.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
