package com.birdnest.market.aem.common.config;

import static org.junit.jupiter.api.Assertions.assertEquals;

import io.wcm.testing.mock.aem.junit5.AemContext;
import io.wcm.testing.mock.aem.junit5.AemContextExtension;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

@ExtendWith(AemContextExtension.class)
class BackendSettingsTest {

  private final AemContext context = new AemContext();

  @Test
  void usesTheLocalBackendByDefault() {
    BackendSettings settings = context.registerInjectActivateService(new BackendSettings());

    assertEquals("http://localhost:8080", settings.getApiUrl());
  }

  @Test
  void usesTheConfiguredAddress() {
    assertEquals("https://api.example.com/market", apiUrlOf("https://api.example.com/market"));
  }

  @Test
  void removesTheSlashAtTheEnd() {
    assertEquals("https://api.example.com", apiUrlOf("https://api.example.com/"));
  }

  private String apiUrlOf(String configured) {
    BackendSettings settings = context.registerInjectActivateService(
        new BackendSettings(), Map.of("apiUrl", configured));
    return settings.getApiUrl();
  }
}
