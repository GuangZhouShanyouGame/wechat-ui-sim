# Reach rules from WeChat's official docs

Fetched from developers.weixin.qq.com on 2026-12-01; dates are each page's own 「最后一次编辑于」. These are **doc** rules: the simulator applies them and marks them `doc`, not `verified`, until seen on a device. Prefix every path with `https://developers.weixin.qq.com`.

## Service account messages

| rule | limits | source |
|---|---|---|
| Template messages still work (「服务号订阅通知功能开启灰度测试，模板消息能力可正常使用」). Certified service accounts only; only user-triggered service notices; no marketing, promotion, red packets or coupons. | 5 categories (changed ≤5×/month), 25 templates, 100k/day (higher above 10W/100W/1000W followers). 3+ duplicate messages from one menu tap is a violation. | /doc/service/guide/product/template_message/Template_Message_Interface · 2026-03-05 |
| A template message can open a mini program via `miniprogram{appid,pagepath}`; with `url` also set the mini program wins, `url` is the fallback on old clients. Not for overseas accounts. | — | /doc/service/api/notify/template/api_sendtemplatemessage · 2025-11-25 |
| Subscription notices (订阅通知): user subscribes first (popup in an article, web page or open tag). Followers receive it in the account; non-followers in 「服务通知」. Can open an article, web page or mini program. | One-time: one message per subscription, no expiry. Long-term: public services only. ≤10 subscribe components per article, ≤5 notices each. | /doc/service/guide/product/subscription_messages/intro · 2026-03-05 |
| Old one-time subscription (get_confirm): each authorisation allows one message; repeated authorisation of one scene does not add up. | scene 0–10000 | /doc/service/guide/product/message/One-time_subscription_info · 2026-07-04 |

## Mini-program subscribe messages

| rule | limits | source |
|---|---|---|
| The popup only opens on a user tap or after a payment callback. One-time: one authorisation, one message. | ≤5 templates per call; one-time and long-term not mixed. | /miniprogram/dev/api/open-api/subscribe-message/wx.requestSubscribeMessage |
| After 「总是保持以上选择，不再询问」 the popup no longer shows and the last choice is reused; changeable only in the mini program's settings. | 30M/day with payments, 10M without | /miniprogram/dev/framework/open-ability/subscribe-message · 2026-11-12 |
| Messages land in 「服务通知」; 「查看详情」 opens the mini program. | — | /miniprogram/dev/framework/open-ability/subscribe-message-overview · 2026-11-24 |

## Customer-service messages

| rule | limits | source |
|---|---|---|
| Service account: a user message opens 48 h for 5 messages; follow, scan, or a click/scancode menu tap opens 1 min for 3. Menu taps never open the 48 h window. | as stated | /doc/service/guide/product/kf/intro · 2026-03-05 |
| Mini program: user message → 48 h / 5; entering the customer-service chat → 1 min / 2. | as stated | /miniprogram/dev/framework/open-ability/customer-message/send · 2026-06-16 |
| Types: text, image, voice, video, music, news (1 external article), mpnewsarticle, msgmenu, wxcard, miniprogrampage (cover 520×416 suggested). Text may embed a mini-program link only for a linked mini program. | — | /doc/service/api/customer/message/api_sendcustommessage · 2026-03-16 |

## Ways to open a mini program

| path | rules | source |
|---|---|---|
| Card shared in a chat | Tap opens it. Default cover = top of the current page, height 80% of screen width. No forced sharing. | /miniprogram/dev/framework/open-ability/share · 2026-11-12 |
| Article in an official account | Cards, links and images allowed without linking. Menus, template and customer-service messages need the mini program linked first: 10 same-entity + 3 other-entity per account, 13 new links per month. | /miniprogram/introduction/index · 2026-07-28 |
| Menu | type `miniprogram`, certified accounts only | /doc/service/api/custommenu/api_createcustommenu · 2025-11-25 |
| H5 open tag `wx-open-launch-weapp` | Only on a user tap of a button in the page. Certified service account on its JS-safe domain, or certified non-personal mini program on its cloud static-hosting domain. WeChat ≥ 7.0.12; scene 1167. | /doc/service/guide/h5/opentag · 2026-07-07 |
| URL Scheme / URL Link | Non-personal entities, released mini programs only, valid ≤30 days, ≤500k generated per day. iOS SMS opens a Scheme directly; Android needs an H5 hop and may show a system confirm. URL Link goes through an official H5 interstitial inside WeChat and on Android. Daily open cap: 6M on the guide page, 3M on the API page (the docs disagree). | /miniprogram/dev/framework/open-ability/url-scheme, url-link, sms · 2026-06-16; API pages · 2026-07-13 |
| Mini-program code / QR | Permanent. API A+C ≤100k codes total; API B unlimited, 5000/min. Plain-link QR codes open via scan or long-press. | /miniprogram/dev/framework/open-ability/qr-code · 2026-07-23 |

## Menu

Up to 3 top-level menus × 5 sub-items; titles 4 / 8 Chinese characters, longer shows 「...」. Types: click, view, miniprogram, two scan types, three photo types, location_select, media_id, article_id, article_view_limited. The client refreshes menus about every 5 minutes. (/doc/service/api/custommenu/api_createcustommenu · 2025-11-25)

## Not documented

Nothing official on how service-account messages are folded or shown in the chat list; that part comes only from device observation (`wechat-facts.md`).
