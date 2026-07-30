# First of All
When downloading and executing the playwright automation for the first time locally, you must have the 'node_modules' folder available and the playwright dependencies and browsers installed. By that, run on root folder:
- npm install
- npx playwright install

Also, you need to create a '.env' file to define the values to be used on tests.

# How to Run Tests on Playwright
By default, its executed on HEADLESS mode.
All options can be used together:


**npx playwright test** [Runs all the end-to-end tests.]

**npx playwright test --ui** [Starts the interactive UI mode.]

**npx playwright test --workers NUMBER** [run all tests specifiying how many workers]

**npx playwright test .\tests\example.spec.js** [Run specific tests]

**npx playwright test example** [run all tests that have 'example' on file name]

**npx playwright test -g "test title"** [run the tests with the specific title]

**npx playwright test --project=browser** [run on specific browser]

**npx playwright test --headed** [run with a headed browser]

**npx playwright test --debug** [run with debug inspector]

**npx playwright test example:2 --debug** [run with debug on specific line]

**npx playwright test --help** [show more options to run with]

**npx playwright test --report=html** [force report generation]

**npx playwright test --trace on** [force TRACE generation]

---
# Codegen inspector
 Command below is to open a webbrowser and inspect the elements, autogenerating the code with the elements:

**npx playwright codegen** // record tests

**npx playwright codegen --browser browsername**                // select browser

**npx playwright codegen --target codelanguage -o location**    // select the code language and save test on file

**npx playwright codegen --viewport-size=800,600**              // select the screen size to emulate

**npx playwright codegen --device="DeviceName"**                // select the device to emulate

**npx playwright codegen --color-scheme=dark**                  // select the device to emulate

**npx playwright codegen -h, --help**                           // display help for command


## Playwright functions and assertions
Since it's an 'async' execution, plawyright uses the 'await' keyword to execute step by step until they finish each execution.
**await page.goto('URL')** // go to a URL

**await page.goto(url, { waitUntil: ['load' | 'domcontentloaded' | 'networkidle'] })** // Parameters to Wait until page is fully loaded

**await page.getByRole('roleName', {name: 'test'})** //

**await page.pause()** // Pause execution and open playwright inspector


## Documentation Useful links
# Auto waiting
https://playwright.dev/docs/actionability


---
## Loading variables with dotenv lib
require('dotenv').config();

console.log(process.env.PORT);      // 3000
console.log(process.env.DB_HOST);   // localhost

require('dotenv').config({ path: './configs/.env.test' }); // load directly from file
require('dotenv').config({ override: true });  // override variables on process.env

## Test commands
# credentials
npx playwright test vijilan/credentials/credentials-azure-application.spec.js --headed --trace on --project=chromium -g 'Validate Credentials - Office365'
npx playwright test vijilan/credentials/credentials-create-forms.spec.js --headed --trace on --project=chromium -g Audit
npx playwright test vijilan/credentials/credentials-page.spec.js --headed --trace on --project=chromium -g Audit
npx playwright test vijilan/credentials/credentials-azure-create-forms.spec.js --headed --trace on --project=chromium -g Office