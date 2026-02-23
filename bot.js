const puppeteer = require('puppeteer');
const ReadLine = require('readline');

const rl = ReadLine.createInterface({
    input: process.stdin,
    output: process.stdout
});

const TYTUL_OGLOSZENIA = "";
const TRESC_OGLOSZENIA = ``;
const INTERVAL_MS = 60 * 60 * 1000;

function waitForEnter(promptText) {
    return new Promise(resolve => rl.question(promptText, () => resolve()));
}

async function start() {
    console.log("=== Starting Bot ===");
    console.log("Opening browser...");

    const browser = await puppeteer.launch({
        headless: false,
        userDataDir: './steam-session',
        defaultViewport: null,
        args: [
            '--start-maximized',
            '--no-sandbox',
            '--disable-setuid-sandbox'
        ]
    });

    const page = await browser.newPage();
    await page.goto('https://steamcommunity.com/app/730/tradingforum/', { waitUntil: 'networkidle2' });

    await waitForEnter("Once you are logged in, press ENTER...");

    console.log("Starting publication loop...");

    await postThread(browser);

    setInterval(() => {
        postThread(browser);
    }, INTERVAL_MS);
}

async function postThread(browser) {
    let czas = new Date().toLocaleTimeString();
    console.log(`[${czas}] Starting thread creation process...`);
    
    try {
        const page = await browser.newPage();
        
        console.log(`[${czas}] Navigating to trading forum...`);
        await page.goto('https://steamcommunity.com/app/730/tradingforum/', { waitUntil: 'networkidle2' });

        console.log(`[${czas}] Searching for 'New Discussion' button...`);
        const successClick = await page.evaluate(() => {
            const elements = Array.from(document.querySelectorAll('a.btn_darkblue_white_innerfade, span'));
            const target = elements.find(el => 
                el.innerText.includes('Rozpocznij nową dyskusję') || 
                el.innerText.includes('Start a New Discussion')
            );
            
            if (target) {
                target.click();
                return true;
            }
            return false;
        });

        if (!successClick) {
            console.error(`[${czas}] Primary button not found! Trying backup method...`);
            const backupBtn = await page.$('.forum_subscribe_area a');
            if (backupBtn) {
                await backupBtn.click();
            } else {
                console.error(`[${czas}] Error: Could not find discussion button.`);
                await page.close();
                return;
            }
        }

        console.log(`[${czas}] Waiting for input fields...`);
        await page.waitForSelector('input[name="topic"]', { timeout: 10000 });

        console.log(`[${czas}] Typing trade offer details...`);
        await page.type('input[name="topic"]', TYTUL_OGLOSZENIA, { delay: 40 });
        await page.type('textarea[name="text"]', TRESC_OGLOSZENIA, { delay: 20 });

        console.log(`[${czas}] Clicking submit button...`);
        await Promise.all([
            page.click('button[type="submit"]'),
            page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {})
        ]);

        console.log(`[${czas}] DONE! Check the forum to confirm your post.`);
        await page.close();

    } catch (error) {
        console.error(`[${czas}] Error occurred:`, error.message);
    }
}

start();
