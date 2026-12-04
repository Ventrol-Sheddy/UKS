const WB = "https://api.worldbank.org/v2";

const WHO = "https://ghoapi.azureedge.net/api";

const countryEl = document.querySelector("#country");

const statusText =
  document.querySelector("#statusText");

const statusDot =
  document.querySelector("#statusDot");

const lastUpdated =
  document.querySelector("#lastUpdated");

const cards =
  document.querySelector("#headlineCards");

const table =
  document.querySelector("#indicatorTable");

const healthBox =
  document.querySelector("#healthBox");

const revenueBox =
  document.querySelector("#revenueBox");

const electionsBox =
  document.querySelector("#electionsBox");

const sources =
  document.querySelector("#sources");


const indicators = {

  "SP.POP.TOTL": {
    name: "Population",
    unit: "people",
    kind: "number"
  },

  "NY.GDP.MKTP.CD": {
    name: "GDP (current US$)",
    unit: "US$",
    kind: "currency"
  },

  "SP.DYN.LE00.IN": {
    name: "Life expectancy at birth",
    unit: "years",
    kind: "decimal"
  },

  "IT.NET.USER.ZS": {
    name: "Individuals using the Internet",
    unit: "%",
    kind: "percent"
  },

  "SH.H2O.SMDW.ZS": {
    name: "Safely managed drinking water",
    unit: "%",
    kind: "percent"
  },

  "NV.AGR.TOTL.ZS": {
    name: "Agriculture value added",
    unit: "% of GDP",
    kind: "percent"
  },

  "NY.GDP.MKTP.KD.ZG": {
    name: "GDP growth",
    unit: "%",
    kind: "percent"
  },

  "SL.UEM.TOTL.ZS": {
    name: "Unemployment",
    unit: "%",
    kind: "percent"
  },

  "SE.XPD.TOTL.GD.ZS": {
    name: "Government expenditure on education",
    unit: "% of GDP",
    kind: "percent"
  }

};


const countries = [

  ["WLD", "World"],

  ["KEN", "Kenya"],
  ["GHA", "Ghana"],
  ["UGA", "Uganda"],
  ["TZA", "Tanzania"],
  ["NGA", "Nigeria"],
  ["ZAF", "South Africa"],
  ["ETH", "Ethiopia"],
  ["EGY", "Egypt"],
  ["RWA", "Rwanda"],

  ["USA", "United States"],
  ["CAN", "Canada"],
  ["GBR", "United Kingdom"],
  ["FRA", "France"],
  ["DEU", "Germany"],

  ["IND", "India"],
  ["CHN", "China"],
  ["JPN", "Japan"],
  ["BRA", "Brazil"],
  ["MEX", "Mexico"],
  ["AUS", "Australia"]

];


countries.forEach(([code, name]) => {

  const option =
    document.createElement("option");

  option.value = code;

  option.textContent =
    `${name} (${code})`;

  countryEl.appendChild(option);

});


countryEl.value = "KEN";


function fmt(value, kind) {

  if (value == null) {
    return "—";
  }

  if (kind === "currency") {

    return "$" +
      Intl.NumberFormat("en-US", {
        notation: "compact",
        maximumFractionDigits: 2
      }).format(value);

  }

  if (kind === "number") {

    return Intl.NumberFormat("en-US", {
      notation: "compact",
      maximumFractionDigits: 2
    }).format(value);

  }

  if (kind === "percent") {

    return Number(value).toFixed(1) + "%";

  }

  return Number(value).toFixed(1);
}


function esc(value) {

  return String(value).replace(
    /[&<>"']/g,

    character => ({

      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"

    }[character])

  );

}


function setStatus(ok, message) {

  statusDot.className =
    "dot " + (ok ? "ok" : "bad");

  statusText.textContent =
    message;

  lastUpdated.textContent =
    "Fetched " +
    new Date().toLocaleString();

}


async function wbIndicator(country, code) {

  const url =
    `${WB}/country/${country}/indicator/` +
    `${encodeURIComponent(code)}` +
    `?format=json&per_page=100&mrv=8`;

  const response =
    await fetch(url);

  if (!response.ok) {

    throw new Error(
      `World Bank HTTP ${response.status}`
    );

  }

  const json =
    await response.json();

  const rows =
    Array.isArray(json) ? json[1] : null;

  if (!rows) {
    return null;
  }

  const row =
    rows.find(
      item =>
        item.value !== null &&
        item.value !== undefined
    );

  if (!row) {
    return null;
  }

  return {

    value: Number(row.value),

    year: row.date,

    unit:
      indicators[code].unit,

    name:
      row.indicator?.value ||
      indicators[code].name,

    url

  };

}


async function load() {

  const country =
    countryEl.value;

  setStatus(
    false,
    "Loading official data…"
  );

  cards.innerHTML = "";

  table.innerHTML = "";

  sources.innerHTML = "";


  try {

    const entries =
      await Promise.all(

        Object.keys(indicators)
          .map(async code => [

            code,

            await wbIndicator(
              country,
              code
            )

          ])

      );


    const valid =
      entries.filter(
        ([, data]) => data
      );


    const headlineCodes = [

      "SP.POP.TOTL",

      "NY.GDP.MKTP.CD",

      "SP.DYN.LE00.IN",

      "IT.NET.USER.ZS"

    ];


    cards.innerHTML =
      headlineCodes.map(code => {

        const data =
          entries.find(
            ([currentCode]) =>
              currentCode === code
          )?.[1];

        const metadata =
          indicators[code];


        return `

          <article class="card">

            <div class="label">
              ${esc(metadata.name)}
            </div>

            <div class="value">
              ${
                data
                  ? fmt(
                      data.value,
                      metadata.kind
                    )
                  : "No data"
              }
            </div>

            <div class="meta">
              ${
                data
                  ? `Observation ${data.year} · World Bank`
                  : "No published value found"
              }
            </div>

          </article>

        `;

      }).join("");


    table.innerHTML = `

      <table class="data-table">

        <thead>

          <tr>
            <th>Indicator</th>
            <th>Value</th>
            <th>Unit</th>
            <th>Observation</th>
            <th>Publisher</th>
          </tr>

        </thead>

        <tbody>

          ${
            entries.map(
              ([code, data]) => `

                <tr>

                  <td>
                    ${esc(
                      indicators[code].name
                    )}
                  </td>

                  <td>
                    ${
                      data
                        ? esc(
                            fmt(
                              data.value,
                              indicators[code].kind
                            )
                          )
                        : "—"
                    }
                  </td>

                  <td>
                    ${esc(
                      indicators[code].unit
                    )}
                  </td>

                  <td>
                    ${
                      data
                        ? esc(data.year)
                        : "—"
                    }
                  </td>

                  <td>
                    World Bank
                  </td>

                </tr>

              `
            ).join("")
          }

        </tbody>

      </table>

    `;


    const population =
      entries.find(
        ([code]) =>
          code === "SP.POP.TOTL"
      )?.[1];


    document.querySelector(
      "#populationMeta"
    ).textContent =
      population
        ? `Latest: ${population.year}`
        : "No observation";


    await drawPopulation(country);


    healthBox.innerHTML = `

      WHO services are connected for
      health metadata.

      Country-specific disease surveillance
      is displayed only when a verified WHO
      or national public-health feed is mapped
      to the country.

    `;


    revenueBox.innerHTML = `

      IMF exposes data through SDMX APIs.

      Revenue values are not displayed until
      a specific IMF dataflow/concept is mapped
      and validated for the selected country.

      <br><br>

      <a
        href="https://data.imf.org/en/Resource-Pages/IMF-API"
        target="_blank"
        rel="noopener"
      >
        IMF API documentation
      </a>

    `;


    electionsBox.innerHTML = `

      No election result is claimed here
      without a source mapping.

      For production deployment, connect
      each country to its official electoral
      authority and store the election date,
      office, result, source URL and
      verification status.

    `;


    sources.innerHTML =
      valid.map(
        ([code, data]) => `

          <div class="source-item">

            <strong>
              ${esc(
                indicators[code].name
              )}
            </strong>

            <span>
              World Bank ·
              ${esc(code)} ·
              observation ${esc(data.year)} ·
              retrieved ${new Date().toISOString()}
            </span>

          </div>

        `
      ).join("");


    setStatus(
      true,
      `Live request succeeded for ${country}`
    );


  } catch (error) {

    setStatus(
      false,
      `Data request failed: ${error.message}`
    );

    healthBox.textContent =
      "Health source check unavailable.";

  }

}


async function drawPopulation(country) {

  const url =
    `${WB}/country/${country}/indicator/` +
    `SP.POP.TOTL?format=json&per_page=100&date=2000:2025`;


  const response =
    await fetch(url);

  if (!response.ok) {
    return;
  }


  const json =
    await response.json();


  const rows =
    (json[1] || [])
      .filter(
        item => item.value != null
      )
      .sort(
        (a, b) =>
          Number(a.date) -
          Number(b.date)
      );


  const canvas =
    document.querySelector(
      "#populationChart"
    );

  const context =
    canvas.getContext("2d");


  const dpr =
    devicePixelRatio || 1;

  const width =
    canvas.clientWidth || 900;

  const height =
    220;


  canvas.width =
    width * dpr;

  canvas.height =
    height * dpr;


  context.scale(dpr, dpr);

  context.clearRect(
    0,
    0,
    width,
    height
  );


  if (!rows.length) {

    context.fillText(
      "No population series available.",
      20,
      30
    );

    return;
  }


  const values =
    rows.map(
      row => Number(row.value)
    );


  const minimum =
    Math.min(...values);

  const maximum =
    Math.max(...values);


  const padding = 36;


  const x = index =>
    padding +
    (
      width -
      padding * 1.4
    ) *
    (
      index /
      (rows.length - 1 || 1)
    );


  const y = value =>
    height -
    padding -
    (
      height -
      padding * 1.5
    ) *
    (
      (value - minimum) /
      (maximum - minimum || 1)
    );


  context.strokeStyle =
    "#33506f";

  context.lineWidth = 1;

  context.beginPath();

  context.moveTo(
    padding,
    padding
  );

  context.lineTo(
    padding,
    height - padding
  );

  context.lineTo(
    width - padding / 2,
    height - padding
  );

  context.stroke();


  context.strokeStyle =
    "#55a5ff";

  context.lineWidth = 2;

  context.beginPath();


  rows.forEach(
    (row, index) => {

      const px =
        x(index);

      const py =
        y(Number(row.value));


      if (index) {
        context.lineTo(px, py);
      } else {
        context.moveTo(px, py);
      }

    }
  );


  context.stroke();


  context.fillStyle =
    "#8ea4bd";

  context.font =
    "11px system-ui";


  context.fillText(
    rows[0].date,
    padding,
    height - 10
  );


  context.fillText(
    rows[rows.length - 1].date,
    width - 60,
    height - 10
  );

}


document
  .querySelector("#refresh")
  .addEventListener(
    "click",
    load
  );


countryEl.addEventListener(
  "change",
  load
);


load();