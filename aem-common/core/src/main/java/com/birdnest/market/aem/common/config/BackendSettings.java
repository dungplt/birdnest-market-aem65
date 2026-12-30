package com.birdnest.market.aem.common.config;

import org.osgi.service.component.annotations.Activate;
import org.osgi.service.component.annotations.Component;
import org.osgi.service.component.annotations.Modified;
import org.osgi.service.metatype.annotations.AttributeDefinition;
import org.osgi.service.metatype.annotations.Designate;
import org.osgi.service.metatype.annotations.ObjectClassDefinition;

/** Where the backend is. An AEM administrator sets it in the OSGi configuration. */
@Component(service = BackendSettings.class)
@Designate(ocd = BackendSettings.Config.class)
public class BackendSettings {

  private String apiUrl;

  @Activate
  @Modified
  void activate(Config config) {
    // The paths of the API start with a slash.
    apiUrl = config.apiUrl().replaceAll("/+$", "");
  }

  public String getApiUrl() {
    return apiUrl;
  }

  /** The OSGi configuration. */
  @ObjectClassDefinition(name = "Birdnest Market - Backend")
  public @interface Config {

    /** Returns the address of the backend, as the browser of a visitor reaches it. */
    @AttributeDefinition(name = "API address",
        description = "Address of the backend, as the browser of a visitor reaches it.")
    String apiUrl() default "http://localhost:8080";
  }
}
