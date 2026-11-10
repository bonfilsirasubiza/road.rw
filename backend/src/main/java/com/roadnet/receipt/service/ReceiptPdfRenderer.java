package com.roadnet.receipt.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Image;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfWriter;
import com.roadnet.receipt.model.Receipt;
import org.springframework.stereotype.Component;

import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;
import java.util.EnumMap;
import java.util.Map;

/**
 * Renders a {@link Receipt} as a self-contained PDF with an embedded QR code.
 * Pure function of the receipt snapshot: it never reads live state, so re-rendering
 * an old receipt reproduces the original document.
 */
@Component
public class ReceiptPdfRenderer {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    public byte[] render(Receipt receipt, String verifyUrl) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 56, 56, 64, 56);
        try {
            PdfWriter.getInstance(document, out);
            document.open();

            Font title = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20, new Color(0xE1, 0x1D, 0x2E));
            Font heading = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, Color.BLACK);
            Font body = FontFactory.getFont(FontFactory.HELVETICA, 11, Color.BLACK);
            Font muted = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.GRAY);

            document.add(new Paragraph("ROAD.rw", title));
            document.add(new Paragraph("Official payment receipt", muted));
            document.add(Paragraph.getInstance(" "));

            document.add(new Paragraph("Receipt number: " + receipt.getReceiptNumber(), heading));
            document.add(new Paragraph("Issued: " + format(receipt.getIssuedAt()), body));
            document.add(new Paragraph("Status: " + receipt.getStatus(), body));
            document.add(Paragraph.getInstance(" "));

            document.add(new Paragraph("Amount paid: " + formatMoney(receipt.getCurrency(), receipt.getAmountMinor()), heading));
            document.add(new Paragraph("In RWF: " + formatMoney("RWF", receipt.getBaseAmountMinor()), body));
            document.add(new Paragraph("Exchange rate: 1 " + receipt.getCurrency() + " = "
                    + receipt.getExchangeRate().stripTrailingZeros().toPlainString() + " RWF", body));
            if (receipt.getDescription() != null && !receipt.getDescription().isBlank()) {
                document.add(new Paragraph("Description: " + receipt.getDescription(), body));
            }
            document.add(Paragraph.getInstance(" "));

            document.add(new Paragraph("Verification code: " + receipt.getVerificationCode(), body));
            if (verifyUrl != null && !verifyUrl.isBlank()) {
                document.add(new Paragraph("Verify at: " + verifyUrl, muted));
            }

            byte[] qr = qrPng(verifyUrl != null && !verifyUrl.isBlank()
                    ? verifyUrl : receipt.getVerificationCode());
            if (qr != null) {
                Image qrImage = Image.getInstance(qr);
                qrImage.scaleToFit(140, 140);
                qrImage.setAlignment(Element.ALIGN_LEFT);
                document.add(Paragraph.getInstance(" "));
                document.add(qrImage);
            }

            document.add(Paragraph.getInstance(" "));
            document.add(new Paragraph(
                    "This receipt is an immutable record generated server-side by ROAD.rw and "
                            + "cannot be edited. Quote the receipt number in any support request.", muted));
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to render receipt PDF", ex);
        } finally {
            document.close();
        }
        return out.toByteArray();
    }

    private byte[] qrPng(String payload) {
        try {
            Map<EncodeHintType, Object> hints = new EnumMap<>(EncodeHintType.class);
            hints.put(EncodeHintType.MARGIN, 1);
            BitMatrix matrix = new QRCodeWriter().encode(payload, BarcodeFormat.QR_CODE, 220, 220, hints);
            int w = matrix.getWidth();
            int h = matrix.getHeight();
            BufferedImage image = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
            for (int x = 0; x < w; x++) {
                for (int y = 0; y < h; y++) {
                    image.setRGB(x, y, matrix.get(x, y) ? 0x000000 : 0xFFFFFF);
                }
            }
            ByteArrayOutputStream png = new ByteArrayOutputStream();
            javax.imageio.ImageIO.write(image, "PNG", png);
            return png.toByteArray();
        } catch (WriterException | java.io.IOException ex) {
            return null;
        }
    }

    private String format(java.time.LocalDateTime when) {
        return when == null ? "-" : DATE.format(when);
    }

    static String formatMoney(String currency, long amountMinor) {
        int digits = com.roadnet.payment.service.PaymentGatewayService.fractionDigits(currency);
        BigDecimal major = BigDecimal.valueOf(amountMinor, digits).setScale(digits, RoundingMode.UNNECESSARY);
        String symbol = switch (currency == null ? "" : currency.toUpperCase()) {
            case "USD" -> "$";
            case "EUR" -> "EUR ";
            case "GBP" -> "GBP ";
            default -> "";
        };
        return symbol + major.toPlainString() + " " + (currency == null ? "" : currency.toUpperCase());
    }
}
