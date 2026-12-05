# Client email — DNS update at Namecheap for the Vercel deployment

Subject: DNS update needed for [yourdomain.co.uk] — Namecheap nameservers → Vercel

Hi [Name],

Thanks for picking the domain up with Namecheap. Vercel has issued the DNS
details for the ROS domain, and they are ready for you to apply. This is a
short job — a nameserver change, one setting on Namecheap — and everything
downstream is on my side.

## What Vercel has given us

**Records for Vercel's DNS page**

| Type | Name | Value          | TTL     |
| ---- | ---- | -------------- | ------- |
| A    | `@`  | `216.198.79.1` | default |

**Nameservers to use at Namecheap**

| Nameserver               |
| ------------------------ |
| `ns1.vercel-dns.com`     |
| `ns2.vercel-dns.com`     |

## 1. Sign in and open the nameserver setting

Namecheap → Domain List → **Manage** next to your domain → **Nameservers**.

## 2. Switch to custom DNS and enter the Vercel nameservers

Choose **Custom DNS** (if DNSPod is offered, leave it off), then enter:

```
ns1.vercel-dns.com
ns2.vercel-dns.com
```

and save.

Two things to be careful about:

- Pick **Custom DNS**, not "Basic DNS" or "DNS Only". Basic DNS only allows
  parking-style A records and cannot accept nameservers, so the change will
  not save.
- Keep the domain registered at Namecheap. You are only changing where DNS is
  served from — do not transfer the domain away from Namecheap.

## 3. One important side effect to know about

Moving the nameservers moves **all** DNS for this domain to Vercel. Anything
currently set at Namecheap for this domain stops resolving once the change
takes effect, and any mail-related records (MX, SPF, DKIM) would have to be
recreated in Vercel's DNS page instead.

That matters here, so please do not add any email records yourself. The records
in the next section go into Vercel, and I will apply them.

## 4. The Resend records for email sending

Resend has issued the records for the sending domain, so that the app's own
email — welcome, sign-in notice and password reset — comes from your domain
rather than a free address. These are:

**Domain verification (DKIM)**

| Type | Host               | Value                                                                                                                                                                                                                                                                                     | TTL     |
| ---- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| TXT  | `resend._domainkey` | `p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCzogclMgH0w8Xuae4JJUz1C8GARmwwxLDtxoF1OtE4gltmUr4ufUbOpHEVBrCwf21DeXRo14ni98/+Opge3zu13+Y5YxBMOU7WLS+LjAV7eWOrwyGiSmfUmcmzUSzh7uM8uWMEAYroGjHy4ATBx5qOzIFOFN27nSul3/2d8XNU/QIDAQAB` | default |

**Enable sending**

| Type  | Host   | Value                       | TTL     |
| ----- | ------ | --------------------------- | ------- |
| CNAME | `rsend` | `rsend-euw1.forge.rmta.net` | default |
| CNAME | `send`  | `send.forge.rmta.net`       | default |

**DMARC (recommended)**

| Type | Host     | Value              | TTL     |
| ---- | -------- | ------------------ | ------- |
| TXT  | `_dmarc` | `v=DMARC1; p=none;` | default |

Resend shows the TTL as "Auto", which is the provider default — the default
value is fine in Vercel's DNS page.

The DMARC policy is set to `p=none`, meaning "monitor only, take no action".
That is deliberate at launch; we will tighten it once sending is stable.

**These are for Vercel's DNS page, not Namecheap.** Once the nameservers point
at Vercel, records added at Namecheap are ignored — so there is nothing for you
to add here. I will add all of them, along with the A record and the `www`
CNAME, in Vercel → Project `ros` → Settings → Domains → DNS Records.

## 5. The one thing to watch: order of operations

Resend can only verify the domain once these records are visible at the domain's
authoritative nameservers. Until the nameserver change takes effect, Namecheap
is still answering for the domain, so Resend will report the domain as
unverified.

So the sequence is:

1. You change the nameservers to the two Vercel nameservers above.
2. I add the A record, the `www` CNAME, and all four Resend records in
   Vercel's DNS page.
3. I check Resend; the domain should verify within a few minutes of the
   records being live.

If you would rather have Resend verified first, I can add the four Resend
records at Namecheap temporarily — they can be deleted from Namecheap and
recreated in Vercel once you are ready to switch. Tell me which way you want
to go.

## 6. What happens after you save

You send me the domain name and confirm the nameservers are saved; I add the
domain to Vercel and populate its DNS page with the A record, the `www` CNAME
and the Resend records; Vercel issues the SSL certificate for the domain —
usually within minutes, occasionally up to a few hours; I set
`NEXT_PUBLIC_SITE_URL` to the new address and update the Supabase site URL and
redirect URLs (`/auth/callback`, `/reset-password`) plus the Google sign-in
authorised origins; I confirm with Resend that the sending domain is verified
and set `EMAIL_FROM` to an address on it and `EMAIL_REPLY_TO` to the support
mailbox; then I test sign-in and password reset on the new domain.

`https://ros-jet.vercel.app` stays live throughout, so nothing goes offline
while this happens.

The nameserver change is not instant — most resolvers pick it up within a few
minutes, but the slower ones can hold the old values for up to 24 to 48 hours.

## If you would rather not change the setting yourself

If you prefer, add me as a secondary admin on the Namecheap account for the
domain and I will make the nameserver change and add every record myself.
Either route works — whichever is easier for you.

Please send the exact domain name when you are ready, and I will take it from
there.

Best regards,
Oladimeji
