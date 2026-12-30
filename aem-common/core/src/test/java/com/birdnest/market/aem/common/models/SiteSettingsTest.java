package com.birdnest.market.aem.common.models;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.birdnest.market.aem.common.config.BackendSettings;
import io.wcm.testing.mock.aem.junit5.AemContext;
import io.wcm.testing.mock.aem.junit5.AemContextExtension;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

@ExtendWith(AemContextExtension.class)
class SiteSettingsTest {

  private final AemContext context = new AemContext();

  @Test
  void givesTheAddressOfTheBackendSettings() {
    context.registerInjectActivateService(
        new BackendSettings(), Map.of("apiUrl", "https://api.example.com/"));
    context.addModelsForClasses(SiteSettings.class);

    SiteSettings settings = context.request().adaptTo(SiteSettings.class);

    assertEquals("https://api.example.com", settings.getApiUrl());
  }
}
