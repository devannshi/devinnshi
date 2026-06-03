# Hospital Equipment Enrichment

Small React application for the hospital equipment enrichment challenge.

## Submission Contents

- `enriched.csv` at the repository root
- Full React source code and enrichment scripts
- Demo video: [Google Drive walkthrough](https://drive.google.com/file/d/1Mfr5F6b1NF808Es88JErTD3AklqOMVyg/view?usp=sharing)

## Features

- Upload a CSV with `manufacturer`, `model`, and `serial number` or `serial_number`
- Enrich each record with `manufactured_date` and `device_type`
- Sort the table ascending by `manufactured_date`
- Show a pie-chart style distribution of device types
- Export the enriched CSV

## Run locally

```bash
npm install
npm run dev
```

The app boots with the provided challenge CSV as a sample dataset when `public/challenge_data-v1.csv` is present.

## Generate the submission CSV

```bash
npm run generate:csv
```

This writes the sorted enriched output to `data/enriched_challenge_data-v1.csv`.

## Notes

- Manufacture dates are inferred from serial-number patterns plus model-specific fallback dates.
- When a serial number only exposes the year, the app normalizes the date to January 1 of that year to keep sorting deterministic.
