package com.birdnest.market.aem.common.models;

import com.day.cq.wcm.api.Page;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import javax.inject.Inject;
import org.apache.sling.api.SlingHttpServletRequest;
import org.apache.sling.models.annotations.Model;
import org.apache.sling.models.annotations.injectorspecific.ScriptVariable;

/** The home page of each language of the site that holds the current page. */
@Model(adaptables = SlingHttpServletRequest.class)
public class LanguageSwitch {

  private final List<Language> languages;

  /**
   * Finds the languages of the site {@code /content/<site>} of the current page.
   *
   * @param currentPage the page that AEM renders
   */
  @Inject
  public LanguageSwitch(@ScriptVariable(name = "currentPage") Page currentPage) {
    List<Language> found = new ArrayList<>();
    // Level 1 is /content/<site>.
    Page site = currentPage.getAbsoluteParent(1);
    if (site != null && site.getPath().startsWith("/content/")) {
      Iterator<Page> homes = site.listChildren();
      while (homes.hasNext()) {
        Page home = homes.next();
        String code = home.getProperties().get("jcr:language", String.class);
        if (code != null) {
          boolean current = (currentPage.getPath() + "/").startsWith(home.getPath() + "/");
          found.add(new Language(code, home.getPath() + ".html", current));
        }
      }
    }
    languages = Collections.unmodifiableList(found);
  }

  public List<Language> getLanguages() {
    return languages;
  }

  /** One entry of the switch. */
  public static final class Language {

    private final String language;
    private final String link;
    private final boolean current;

    private Language(String language, String link, boolean current) {
      this.language = language;
      this.link = link;
      this.current = current;
    }

    public String getLanguage() {
      return language;
    }

    /** Returns the name of the language in that language, for example "Tiếng Việt". */
    public String getName() {
      Locale locale = Locale.forLanguageTag(language.replace('_', '-'));
      return locale.getDisplayLanguage(locale);
    }

    public String getLink() {
      return link;
    }

    public boolean isCurrent() {
      return current;
    }
  }
}
