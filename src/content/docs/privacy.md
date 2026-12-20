---
title: Privacy Policy
description: GDPR privacy policy for escurel.io operated by DataZoo GmbH, explaining hosting, minimal logs, and zero third-party ad tracking.
pagefind: false
editUrl: false
head:
  - tag: meta
    attrs:
      name: robots
      content: noindex, follow
---

Data protection is a priority for **DataZoo GmbH**. You can browse **escurel.io** without providing any personal data, without cookie banners, and without third-party advertising trackers.

## Controller

DataZoo GmbH  
Quellenstrasse 7  
70376 Stuttgart  
Germany  
Email: [contact@data-zoo.de](mailto:contact@data-zoo.de)  
Phone: +49 177 3073737

Registration: Amtsgericht Stuttgart, HRB 769481 · USt.-ID: `DE323967692`

## Zero telemetry in the Escurel software & Claude Code plugin

- **Escurel CLI & daemon (`escurel`, `escurel-server`):** Collect and transmit **zero product telemetry** to DataZoo GmbH. In default local mode (`--provider zero`), all files, searches, and indexes stay 100% on your machine with zero network egress. If you explicitly configure a hosted embedding provider (`gemini`, `openai`, `openrouter`) or cloud sync (`--sync-dir`, `escurel mirror login`), data is sent solely to the provider account you configure.
- **Claude Code plugin (`DataZooDE/escurel`):** Collects and sends nothing by itself. It runs your local `escurel` binary and talks only to your loopback daemon (`http://127.0.0.1:8080`) or a remote `ESCUREL_SERVER` you explicitly configure.

## Website hosting & server log files (escurel.io)

When you access **escurel.io** (hosted on Firebase Hosting), technical access data may be processed in server log files to deliver the site securely and reliably:

1. Browser type and version
2. Operating system used by the accessing system
3. Referrer URL
4. Requested sub-page path
5. Date and time of access
6. IP address and Internet service provider

This processing is based on Art. 6 (1) (f) GDPR (legitimate interest in secure, reliable website delivery). DataZoo GmbH does not use this data to build user profiles or run third-party advertising analytics.

## Web fonts

This site loads typography (`Arvo`, `Lato`, `JetBrains Mono`) via Google Fonts stylesheets configured in the page `<head>`. When your browser requests those font files, your IP address is transmitted to Google's font CDN as part of standard HTTP delivery.

## Early Access & Consultation forms

Submitting a **Hosted Team Early Access** or **Self-Hosted Organisation Consultation** form on **escurel.io** is completely voluntary. We process only the information you actively enter in the form (such as your name, work email address, team size or organisation name, selected AI tools or integration requirements, preferred timeframe, and any optional notes) together with the page URL from which the inquiry was sent.

- **Processing & infrastructure:** Form submissions are sent over HTTPS to serverless **Firebase Cloud Functions** in the **EU (`europe-west3`, Frankfurt, Germany)** and forwarded into **DataZoo GmbH's Google Workspace** environment (Google Sheets for inquiry tracking, Gmail for confirmation and direct reply, and internal Google Chat notifications) solely to handle your request.
- **Legal basis:** Processing is based on **Art. 6 (1) (b) GDPR** (pre-contractual steps and responding to your requested inquiry) and **Art. 6 (1) (f) GDPR** (legitimate interest in reliable B2B inquiry handling and spam prevention).
- **Zero tracking cookies & zero ad networks:** Submitting a form sets **zero tracking cookies**, builds **no behavioral profiles**, and shares **no data with third-party advertising networks**.
- **Retention & erasure:** We retain inquiry records only as long as required to respond to your request or comply with statutory obligations. You may request access or deletion at any time via [contact@data-zoo.de](mailto:contact@data-zoo.de).

## External links & contact by email

If you contact us via email ([contact@data-zoo.de](mailto:contact@data-zoo.de)) or follow external links (such as GitHub), processing of any data you provide is governed by your inquiry (Art. 6 (1) (b) or (f) GDPR) or the respective third party's privacy policy.

## Definitions & your rights under the GDPR

Under the General Data Protection Regulation (GDPR), every data subject has the right to:

- Confirmation of whether personal data is processed
- Access to stored personal data (Art. 15 GDPR)
- Rectification of inaccurate data (Art. 16 GDPR)
- Erasure ("right to be forgotten", Art. 17 GDPR)
- Restriction of processing (Art. 18 GDPR)
- Data portability (Art. 20 GDPR)
- Objection to processing (Art. 21 GDPR)
- Withdrawal of consent at any time (Art. 7 (3) GDPR)
- Lodging a complaint with a supervisory authority (Art. 77 GDPR)

To exercise any of these rights, contact [contact@data-zoo.de](mailto:contact@data-zoo.de).
