# Makzo's plain makhana website

A static site: `index.html` with every image beside it in the same folder. No build step.

Products and prices live in the `P` object near the top of the script in `index.html`:
- Premium Makhana, 6 suta, 250 g, ₹500
- Normal Makhana, 4–5 suta, 250 g, ₹350

Checkout: "Proceed to payment" shows the "FSSAI licence pending" pop-up. Nothing is sent anywhere and no payment is taken; the bag and address are saved in the shopper's own browser.

## Update staging

Edit the files in this directory on the `staging` branch. Push to `staging`
or merge a pull request into it to deploy to https://staging.makzos.com.
The `makzos-staging` Vercel project serves this directory without a build step.
