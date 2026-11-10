package com.roadnet.model;

import com.roadnet.model.enums.TransactionMethod;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Payment rail configuration for Road Wallet (monetary value). Must remain structurally
 * separate from any future Road Points (non-cash reputation) system — do not merge these concepts.
 */
@Entity
@Table(name = "payment_method_configs")
public class PaymentMethodConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, unique = true, length = 20)
    private TransactionMethod method;

    @Column(nullable = false)
    private boolean enabled = true;

    @Column(name = "gateway_name", length = 50)
    private String gatewayName;

    @Column(name = "config_json")
    private String configJson;

    public PaymentMethodConfig() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public TransactionMethod getMethod() { return method; }
    public void setMethod(TransactionMethod method) { this.method = method; }
    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public String getGatewayName() { return gatewayName; }
    public void setGatewayName(String gatewayName) { this.gatewayName = gatewayName; }
    public String getConfigJson() { return configJson; }
    public void setConfigJson(String configJson) { this.configJson = configJson; }
}
