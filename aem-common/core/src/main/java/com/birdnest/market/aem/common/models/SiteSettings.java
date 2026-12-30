package com.birdnest.market.aem.common.models;

import com.birdnest.market.aem.common.config.BackendSettings;
import javax.inject.Inject;
import org.apache.sling.api.SlingHttpServletRequest;
import org.apache.sling.models.annotations.Model;
import org.apache.sling.models.annotations.injectorspecific.OSGiService;

/** Settings that a page gives to the browser. */
@Model(adaptables = SlingHttpServletRequest.class)
public class SiteSettings {

  private final String apiUrl;

  /**
   * Reads the settings.
   *
   * @param backend the settings of the backend
   */
  @Inject
  public SiteSettings(@OSGiService BackendSettings backend) {
    apiUrl = backend.getApiUrl();
  }

  public String getApiUrl() {
    return apiUrl;
  }
}
