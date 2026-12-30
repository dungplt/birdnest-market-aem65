package com.birdnest.market.aem.market.models;

import com.day.cq.wcm.api.Page;
import javax.inject.Inject;
import org.apache.sling.api.SlingHttpServletRequest;
import org.apache.sling.models.annotations.Model;
import org.apache.sling.models.annotations.injectorspecific.ScriptVariable;

/**
 * The home, post list, post and store page in the language of the current page. Outside a language
 * tree of {@code /content}, each link is null.
 */
@Model(adaptables = SlingHttpServletRequest.class)
public class MarketPages {

  private final String homePath;
  private final String currentPath;

  /**
   * Finds the home page: the nearest page, from the current page up, that has a language.
   *
   * @param currentPage the page that AEM renders
   */
  @Inject
  public MarketPages(@ScriptVariable(name = "currentPage") Page currentPage) {
    Page home = currentPage;
    while (home != null && home.getProperties().get("jcr:language", String.class) == null) {
      home = home.getParent();
    }
    homePath = home != null && home.getPath().startsWith("/content/") ? home.getPath() : null;
    currentPath = currentPage.getPath();
  }

  public String getHomeLink() {
    return link("");
  }

  public String getPostsLink() {
    return link("/posts");
  }

  public String getPostLink() {
    return link("/post");
  }

  public String getStoreLink() {
    return link("/store");
  }

  public boolean isHome() {
    return currentPath.equals(homePath);
  }

  public boolean isPosts() {
    return homePath != null && currentPath.equals(homePath + "/posts");
  }

  private String link(String child) {
    return homePath == null ? null : homePath + child + ".html";
  }
}
