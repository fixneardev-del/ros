# DNS records — Vercel and Resend

Records for the ROS domain, as issued by Vercel and Resend. The domain is
registered at Namecheap but its nameservers point at Vercel, so the domain's DNS
is served from **Vercel's DNS page**, not from Namecheap.

- Prepared: 5 December 2026
- Domain: `[yourdomain.co.uk]` — *replace with the domain name before sending*
- Deployment: Vercel project `ros`, live at `https://ros-jet.vercel.app`
- Mail provider: Resend (sending domain verification)

## Where each record goes

| Record set                       | Applied by the client at Namecheap | Added by us at Vercel | Purpose |
| -------------------------------- | ---------------------------------- | --------------------- | ------- |
| Nameservers                      | Yes — one nameserver change        | No                    | Hands DNS control to Vercel so the rest can be added in one place |
| A record for the root domain     | No                                 | Yes                   | Points the domain at the Vercel deployment |
| `www` CNAME                      | No                                 | Yes                   | Points `www` at the same deployment |
| Resend DKIM, sending and DMARC   | No                                 | Yes                   | Lets the app send email from the domain and keeps it deliverable |

Only the nameserver change needs the client. Everything else is applied in
Vercel, which is why it is included here.

## Vercel records

| Type | Name | Value          | TTL     |
| ---- | ---- | -------------- | ------- |
| A    | `@`  | `216.198.79.1` | default |

The `www` CNAME value is unique to this project, so it is read from Vercel →
Project `ros` → Settings → Domains rather than written down here.

### Vercel nameservers

Enter these at Namecheap → Domain List → Manage → Nameservers → **Custom DNS**:

| Nameserver           |
| -------------------- |
| `ns1.vercel-dns.com` |
| `ns2.vercel-dns.com` |

<!-- The DKIM value below carries <wbr> elements so the browser can break it
     across lines. The print CSS has no word-break or overflow-wrap, so without
     them the 218-character value expands the table past the page width and
     pushes the remaining columns off the page. <wbr> adds break opportunities
     without adding a character to the copied text. Do not remove them, and do
     not add them to the email source, where raw HTML would be visible. -->

## Resend records

### Domain verification (DKIM)

| Type | Host                | Value                                                                                                                                                                                                                                                                                      | TTL     |
| ---- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| TXT  | `resend._domainkey` | <code>p=MIGfMA0GCSqGSIb3DQEBAQ<wbr>UAA4GNADCBiQKBgQCzogclMg<wbr>H0w8Xuae4JJUz1C8GARmwwxL<wbr>DtxoF1OtE4gltmUr4ufUbOpH<wbr>EVBrCwf21DeXRo14ni98/+Op<wbr>ge3zu13+Y5YxBMOU7WLS+LjA<wbr>V7eWOrwyGiSmfUmcmzUSzh7u<wbr>M8uWMEAYroGjHy4ATBx5qOzI<wbr>FOFN27nSul3/2d8XNU/QIDAQ<wbr>AB</code> | default |

### Enable sending

| Type  | Host   | Value                       | TTL     |
| ----- | ------ | --------------------------- | ------- |
| CNAME | `rsend` | `rsend-euw1.forge.rmta.net` | default |
| CNAME | `send`  | `send.forge.rmta.net`       | default |

### DMARC (recommended)

| Type | Host     | Value              | TTL     |
| ---- | -------- | ------------------ | ------- |
| TXT  | `_dmarc` | `v=DMARC1; p=none;` | default |

Resend shows the TTL as "Auto", which is the provider default. The default
value is what Vercel's DNS page uses, so it is left as it is. The DMARC policy
is `p=none` — monitor only, take no action — which is deliberate at launch and
will be tightened once sending is stable.

### The DKIM value for copying

The value above is one unbroken 218-character string. It is wrapped across
lines here so it fits the page, but nothing has been added or removed — copy it
from here and paste it as a single line.

<pre><code>p=MIGfMA0GCSqGSIb3DQEBAQ<wbr>UAA4GNADCBiQKBgQCzogclMg<wbr>H0w8Xuae4JJUz1C8GARmwwxL<wbr>DtxoF1OtE4gltmUr4ufUbOpH<wbr>EVBrCwf21DeXRo14ni98/+Op<wbr>ge3zu13+Y5YxBMOU7WLS+LjA<wbr>V7eWOrwyGiSmfUmcmzUSzh7u<wbr>M8uWMEAYroGjHy4ATBx5qOzI<wbr>FOFN27nSul3/2d8XNU/QIDAQ<wbr>AB</code></pre>

## Order of operations

Resend verifies the domain against the domain's authoritative nameservers, so
the records must be live at Vercel before verification can pass.

| Step | Action | Owner | Note |
| ---- | ------ | ----- | ---- |
| 1 | Change the domain's nameservers to the two Vercel nameservers | Client | Namecheap → Domain List → Manage → Nameservers → Custom DNS |
| 2 | Add the A record, the `www` CNAME and the four Resend records | Us | Vercel → Project `ros` → Settings → Domains → DNS Records |
| 3 | Confirm the domain verifies in Resend | Us | Usually within a few minutes of step 2 |
| 4 | Issue the SSL certificate for the domain | Vercel | Minutes, occasionally a few hours |
| 5 | Update `NEXT_PUBLIC_SITE_URL`, Supabase redirect URLs and Google sign-in origins | Us | Keeps sign-in and password reset working on the new domain |
| 6 | Set `EMAIL_FROM` and `EMAIL_REPLY_TO` on the verified domain | Us | Requires step 3 to have passed |

The `https://ros-jet.vercel.app` address stays live throughout, so nothing goes
offline during the change.

## Verifying the records

After the nameserver change and the record additions:

```bash
dig A [yourdomain.co.uk] +short          # expect 216.198.79.1
dig CNAME www.[yourdomain.co.uk] +short  # expect the project's Vercel CNAME
dig TXT resend._domainkey.[yourdomain.co.uk] +short
dig TXT _dmarc.[yourdomain.co.uk] +short
```

Resolution can take a few minutes; slower resolvers may hold the previous
values for up to 24 to 48 hours.

## Note on mail records

These records cover sending only. They do not create a mailbox. If a support
mailbox such as `hello@[yourdomain.co.uk]` is wanted, its MX records also live
in Vercel's DNS page, and the mailbox itself is created with the mail provider.
