package com.roadnet.dto;

import com.roadnet.model.enums.AccountType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class AdminAccountCreateRequest {

    @NotNull(message = "Account type is required")
    private AccountType accountType;

    @NotBlank(message = "Email is required")
    @Email(message = "Email must be valid")
    @Size(max = 255)
    private String email;

    @NotBlank(message = "A name is required")
    @Size(max = 120, message = "Name must be at most 120 characters")
    private String name;

    @Pattern(regexp = "^[a-zA-Z0-9_.]{3,30}$", message = "Username must be 3-30 characters (letters, numbers, underscores, dots)")
    private String username;

    @Size(max = 100, message = "Country must be at most 100 characters")
    private String country;

    @Size(max = 100, message = "City must be at most 100 characters")
    private String city;

    @Size(max = 255, message = "Message must be at most 255 characters")
    private String message;

    public AccountType getAccountType() { return accountType; }
    public void setAccountType(AccountType accountType) { this.accountType = accountType; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
}