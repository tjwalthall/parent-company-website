# Parent Company website analytics

This setup measures visits to `parentcompanyllc.com`, including Outside Timer and Fresh Guess pages. The shared `analytics.js` controls consent and loads the Google tag after permission. It includes no iOS analytics SDK.

| Setting | Value |
| --- | --- |
| Measurement ID | `G-8S0EYMZY3M` |
| Web stream ID | `16457662138` |
| Website | `https://parentcompanyllc.com/` |
| Website privacy page | `/privacy/website/` |
| Browser choice and analytics-cookie lifetime | Up to 180 days |

## Finish the Google Analytics dashboard setup

1. Open [Google Analytics](https://analytics.google.com/) and select the property containing this web stream. Go to **Admin → Data collection and modification → Data streams**, open the website stream, and confirm both IDs above. The measurement ID is public configuration.
2. In **Enhanced measurement**, turn the main switch **off**. The website sends its selected scroll, section, catalog, and App Store events itself. Google still collects the standard page view and session/engagement events. This also prevents the automatic `scroll` and outbound `click` events from reporting the same interactions alongside the custom events. [Google's enhanced measurement guide](https://support.google.com/analytics/answer/9216061?hl=en)
3. Under the stream's **Google tag → Configure tag settings**, review **Manage automatic event detection** if shown. Keep browser-history page views and the other interaction detectors off here too. A Google tag can share its automatic detection settings with multiple destinations. [Google tag settings](https://support.google.com/analytics/answer/12131703?hl=en)
4. Under **Admin → Data collection and modification → Data collection**, keep Google signals disabled. The website separately denies all advertising consent categories. Review the property's data-sharing and product-link settings before enabling any advertising integration. Google's 2026 changes make advertising consent controls particularly relevant. [Google signals](https://support.google.com/analytics/answer/9445345?hl=en), [2026 data-control changes](https://support.google.com/analytics/answer/17016975)
5. Review the property's **Data retention** setting and its **Reset user data on new activity** option. For a short retention window, use **2 months** and turn resetting on new activity off. Record the selected duration in the operational record below. The website's 180-day cookie setting controls browser storage. Google's user/event retention is a separate property setting, and aggregate reports can remain longer. [Google Analytics data retention](https://support.google.com/analytics/answer/7667196?hl=en)

The shared script applies global privacy and page-view defaults before Google initializes. Automatic initial page views are disabled; the site sends exactly one explicit page_view with its sanitized address, title, referrer, and content group. Every explicit event carries those page fields. Google records normal session/engagement events. Adding a second Google tag, a duplicate Analytics tag in Google Tag Manager, or a dashboard rule that recreates these events would inflate reporting.

## Register useful report dimensions

Open **Admin → Data display → Custom definitions → Custom dimensions → Create custom dimensions**. For each row, choose **Event** scope, enter the exact event parameter, and save. An Editor or Administrator can create these definitions. New custom definitions can take 24–48 hours to appear in reports. [Event-scoped custom dimensions](https://support.google.com/analytics/answer/14239696?hl=en)

| Display name | Event parameter | Purpose |
| --- | --- | --- |
| Product | `app_name` | Product associated with an App Store or catalog click |
| CTA placement | `cta_placement` | Which link or call to action was clicked |
| Section name | `section_name` | Which page section was viewed |
| Destination type | `destination_type` | Catalog destination, such as support or privacy |
| Scroll depth | `scroll_percent` | The 25, 50, 75, or 90 percent milestone reached |

Use Google's existing **Content group** dimension for `content_group` and **Link URL** for `link_url`. The custom `scroll_depth` event sends both `percent_scrolled` and `scroll_percent`. Register **Scroll depth** from `scroll_percent` for these reports. Google's built-in **Percent scrolled** dimension is associated with `percent_scrolled`, but its population from this custom event should be verified before using it in place of the registered dimension. [Google's dimension reference](https://developers.google.com/analytics/devguides/reporting/data/v1/api-schema)

## Mark the App Store click as a key event

After one consenting visitor triggers `app_store_click`, open **Admin → Data display → Events → Recent events**, find that event, and click its star to mark it as a key event. This uses the event already sent by the site. A new event may take time to appear. Marking it applies to future reporting. [Mark events as key events](https://support.google.com/analytics/answer/13128484?hl=en)

The resulting key event measures a website visitor clicking through to Apple. It cannot confirm an App Store download, purchase, or app use. Keep any purchase attribution from Apple reporting separate from this website metric.

## What the site records

All events require analytics permission and HTTPS on `parentcompanyllc.com` or `www.parentcompanyllc.com`. Local and preview hosts stay outside this property.

| Event | When it is sent | Additional parameters |
| --- | --- | --- |
| `page_view` | Sent once explicitly after consent and initialization, with automatic initial views disabled | Sanitized page address and referrer, page title, `content_group` |
| `scroll_depth` | First crossing of each 25%, 50%, 75%, and 90% milestone per page | `percent_scrolled`, `scroll_percent` |
| `section_view` | A named section remains meaningfully visible for at least one second while the page is focused, once per page | `section_name` |
| `app_store_click` | A tagged App Store link is activated | `app_name`, `cta_placement`, sanitized `link_url` |
| `app_catalog_click` | A tagged link in the homepage app catalog is activated | `app_name`, `destination_type`, `cta_placement` |

The `content_group` values distinguish `outside_timer`, `fresh_guess`, and `parent_company` content. Fresh Guess currently has a catalog entry, support page, and app privacy page. Its catalog links lead to support and privacy. A Fresh Guess App Store click becomes measurable when the website has a verified App Store link.

## Compare traffic and campaigns

In **Reports → Acquisition → Traffic acquisition**, compare **Session source / medium** and **Session campaign** alongside **Sessions**, **Key events**, and **Session key event rate**. Select `app_store_click` for the key-event columns. That rate is the share of measured sessions containing an App Store click, so repeated clicks in one session do not increase the session count. Report navigation may vary with the property's report collection. [Traffic acquisition report](https://support.google.com/analytics/answer/12923437?hl=en)

For page visits and approximate unique visitors, use **Reports → Engagement → Pages and screens**, and compare Views and Active users by page path. The **Average engagement time per active user** metric measures time with the webpage in focus, after analytics permission. It is more useful here than elapsed time in an abandoned background tab. [Google's engagement definition](https://support.google.com/analytics/answer/11109416?hl=en)

In **Explore → Free form**, use Event count with Event name, Product, CTA placement, Section name, and Content group to inspect the custom events. Filter to the relevant event when comparing its parameters. For a source-to-App-Store comparison, use session traffic dimensions and the selected key-event rate. A filter that leaves only `app_store_click` events also removes non-clicking sessions from the denominator.

Tag paid or social links consistently. A usable example is `https://parentcompanyllc.com/outside-timer/?utm_source=instagram&utm_medium=paid_social&utm_campaign=outside_timer_launch&utm_content=phone_trees_01`. Give each creative its own `utm_content`, then compare **Session manual ad content** in an exploration. The site accepts validated `utm_source`, `utm_medium`, `utm_campaign`, `utm_id`, `utm_content`, and `utm_term`. Other query values and fragments are removed from the page address sent to Analytics. Keep personal information out of these campaign labels. [Google's campaign URL guide](https://support.google.com/analytics/answer/10917952?hl=en)

Visits and users in these reports describe people who allow analytics and whose browsers permit it. They are consent-limited estimates. Browser blocking, deleted cookies, and multiple browsers can affect counts. Realtime is suited to collection checks, with full campaign analysis in Acquisition after processing.

## Consent behavior and checks

The initial choice is optional. Before Allow, after Reject, and while a Global Privacy Control or Do Not Track signal is active, the site makes no Google Analytics requests. The local-storage key `pc_analytics_consent_v1` remembers the choice as `granted` or `denied` with an `expiresAt` value, for up to 180 days. **Analytics settings** reopens the choice. Withdrawal removes accessible first-party GA cookies, disables collection, and reloads the page. It does not erase previously collected reporting data.

When analytics is allowed, `analytics_storage` is granted while `ad_storage`, `ad_user_data`, and `ad_personalization` stay denied. `allow_google_signals` and `allow_ad_personalization_signals` are false. Cookies use `cookie_expires` of 15,552,000 seconds and `cookie_update: false`. Page addresses retain only validated campaign parameters, and referrers contain only their origin. This is basic consent mode, with the tag blocked until permission. [Google consent-mode behavior](https://developers.google.com/tag-platform/security/concepts/consent-mode)

Before considering a deployment verified, check the following in a production browser with Network open. A local preview confirms the interface and production-host guard, and intentionally produces no live Analytics data.

| Check | Expected result |
| --- | --- |
| New browser state, no choice | Choice appears, with no Google tag or Analytics collection request |
| Reject, then navigate or reload | No Google requests, rejection remains remembered |
| Allow | Tag loads once, one explicit initial page view is sent, expected custom events appear |
| Reopen settings and reject | GA cookies are removed, page reloads, no new Google requests |
| Global Privacy Control or Do Not Track | Analytics remains disabled, including with a previously saved Allow |
| Campaign link with extra query/hash data | Only allowlisted validated UTMs appear in the sent page address |
| Outside Timer App Store CTA | One `app_store_click` with product and placement per activation |
| Fresh Guess catalog links | `app_catalog_click` identifies support or privacy destination |
| Scroll/section checks | Milestones and viewed sections each report once per page |

For a quick live check, open **Reports → Realtime** and allow analytics on the production website. Visit an app page and activate its App Store CTA. Realtime shows recent activity, while acquisition attribution is more complete in the Acquisition reports. [Realtime report](https://support.google.com/analytics/answer/9271392?hl=en)

For individual event parameters, add `?analytics_debug=1` to a production page URL (use `&analytics_debug=1` if the URL already has a query), give analytics permission, and open **Admin → Data display → DebugView**. The debug flag is excluded from the page address sent to Analytics. Alternatively, connect your production browser through [Google Tag Assistant](https://tagassistant.google.com/), give analytics permission, then use **Admin → Data display → DebugView**. DebugView requires debug mode, which Tag Assistant can enable for your browser. Finish the debug session after testing. Normal visitors should not receive a site-wide `debug_mode` setting. [DebugView instructions](https://support.google.com/analytics/answer/7201382?hl=en)

## Operational record

- Local verification completed December 1, 2026: 17 isolated consent/event checks passed, including consent expiry, cross-tab withdrawal, privacy signals, URL filtering, and click/scroll/section deduplication. All 16 content pages include one shared script; 212 local links/assets resolve. Desktop and phone consent/navigation checks passed. These checks verify local behavior and event configuration; delivery to the live Google property is pending publication.
- Google dashboard configuration remains pending: turn Enhanced measurement off, register report dimensions, mark app_store_click as a key event, and record the selected server-side retention period.
- December 3, 2026: the published assets matched the local code. Google Tag Assistant confirmed production page views, section views, all four scroll milestones, and App Store clicks with nav/finale placement. Consent rejection, persistence, and withdrawal were verified on production. A real Google-hit test exposed an initial URL-filter ordering gap; corrected defaults now precede initialization, and explicit page views/events carry sanitized page fields. The corrected build passed 18 behavior checks and real-tag integration tests with one initial page view and an extra non-campaign test parameter removed while UTMs were retained. This correction is saved locally for publication; production recheck is pending that upload.
- Google report configuration remains unverified without dashboard access: custom dimensions and the app_store_click key-event marker should be confirmed. No visit-to-purchase claim is made.
