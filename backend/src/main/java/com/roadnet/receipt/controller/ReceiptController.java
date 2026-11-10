package com.roadnet.receipt.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.receipt.dto.ReceiptResponse;
import com.roadnet.receipt.model.Receipt;
import com.roadnet.receipt.service.ReceiptService;
import com.roadnet.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/receipts")
public class ReceiptController {

    private final ReceiptService receiptService;

    public ReceiptController(ReceiptService receiptService) {
        this.receiptService = receiptService;
    }

    @GetMapping
    public Page<ReceiptResponse> listMine(@RequestParam(defaultValue = "0") int page,
                                          @RequestParam(defaultValue = "20") int size) {
        return receiptService.listMine(requireUser().getId(), page, size)
                .map(r -> ReceiptResponse.from(r, receiptService.verifyBaseUrl()));
    }

    /** Fetch (or lazily issue) the receipt for a successful payment intent. */
    @GetMapping("/payment-intents/{intentId}")
    public ReceiptResponse forIntent(@PathVariable Long intentId) {
        return ReceiptResponse.from(
                receiptService.getOrCreateForIntent(requireUser(), intentId),
                receiptService.verifyBaseUrl());
    }

    @GetMapping("/{receiptNumber}")
    public ReceiptResponse get(@PathVariable String receiptNumber) {
        return ReceiptResponse.from(
                receiptService.getByNumber(requireUser(), receiptNumber),
                receiptService.verifyBaseUrl());
    }

    @GetMapping("/verify/{code}")
    public ReceiptResponse verify(@PathVariable String code) {
        return ReceiptResponse.from(receiptService.verifyByCode(code), receiptService.verifyBaseUrl());
    }

    @GetMapping(value = "/{receiptNumber}/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> pdf(@PathVariable String receiptNumber) {
        Receipt receipt = receiptService.getByNumber(requireUser(), receiptNumber);
        byte[] body = receiptService.renderPdf(receipt);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + receipt.getReceiptNumber() + ".pdf\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(body);
    }

    private User requireUser() {
        User user = CurrentUser.get();
        if (user == null) {
            throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        return user;
    }
}
