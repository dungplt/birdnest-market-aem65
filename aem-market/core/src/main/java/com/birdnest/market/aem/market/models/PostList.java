package com.birdnest.market.aem.market.models;

import java.util.Arrays;
import java.util.stream.Collectors;
import javax.inject.Inject;
import org.apache.sling.api.SlingHttpServletRequest;
import org.apache.sling.api.resource.ValueMap;
import org.apache.sling.models.annotations.Model;
import org.apache.sling.models.annotations.injectorspecific.ScriptVariable;

/** The tags, the layout and the button of a post list, from the values of its dialog. */
@Model(adaptables = SlingHttpServletRequest.class)
public class PostList {

  /** The backend gives at most this number of posts for one request. */
  private static final long MAX_POSTS = 50;
  private static final long DEFAULT_LIMIT = 10;
  private static final long MAX_DESKTOP_COLUMNS = 6;
  private static final long DEFAULT_DESKTOP_COLUMNS = 5;
  private static final long MAX_DESKTOP_ROWS = 8;
  private static final long DEFAULT_DESKTOP_ROWS = 2;
  private static final long MAX_MOBILE_COLUMNS = 3;
  private static final long DEFAULT_MOBILE_COLUMNS = 2;
  private static final long MAX_MOBILE_ROWS = 16;
  private static final long DEFAULT_MOBILE_ROWS = 5;

  private final ValueMap properties;

  @Inject
  public PostList(@ScriptVariable(name = "properties") ValueMap properties) {
    this.properties = properties;
  }

  public long getDesktopColumns() {
    return number("desktopColumns", DEFAULT_DESKTOP_COLUMNS, MAX_DESKTOP_COLUMNS);
  }

  public long getDesktopRows() {
    return number("desktopRows", DEFAULT_DESKTOP_ROWS, MAX_DESKTOP_ROWS);
  }

  public long getMobileColumns() {
    return number("mobileColumns", DEFAULT_MOBILE_COLUMNS, MAX_MOBILE_COLUMNS);
  }

  public long getMobileRows() {
    return number("mobileRows", DEFAULT_MOBILE_ROWS, MAX_MOBILE_ROWS);
  }

  /** The number of posts on desktop. */
  public long getDesktopPosts() {
    return isCarousel()
        ? number("limit", DEFAULT_LIMIT, MAX_POSTS)
        : getDesktopColumns() * getDesktopRows();
  }

  /** The number of posts on mobile. A list with pages has the same posts on each device. */
  public long getMobilePosts() {
    return isCarousel() || properties.get("showTools", false)
        ? getDesktopPosts()
        : getMobileColumns() * getMobileRows();
  }

  /** The number of posts to load: enough for desktop and mobile. */
  public long getSize() {
    return Math.max(getDesktopPosts(), getMobilePosts());
  }

  /** The codes of the tags that the author chose, separated by commas for the backend. */
  public String getTags() {
    return Arrays.stream(properties.get("tagCodes", new String[0]))
        .map(String::trim)
        .filter(code -> !code.isEmpty())
        .collect(Collectors.joining(","));
  }

  /** The link that the author set for the button, or null. */
  public String getButtonLink() {
    String link = properties.get("buttonLink", String.class);
    if (link == null || link.trim().isEmpty()) {
      return null;
    }
    // The dialog stores a page as a path without an extension.
    return link.matches("/content/[^.?#]*") ? link + ".html" : link;
  }

  private boolean isCarousel() {
    return "carousel".equals(properties.get("display", String.class));
  }

  private long number(String name, long defaultValue, long max) {
    return Math.min(Math.max(properties.get(name, defaultValue), 1), max);
  }
}
