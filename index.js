
// Simple currency converter using exchangerate.host (no API key required)
// Elements
const amountInput = document.getElementById('amount');
const fromSelect = document.getElementById('from');
const toSelect = document.getElementById('to');
const convertBtn = document.getElementById('convert');
const msg = document.getElementById('rate-msg');
const flagFrom = document.getElementById('flag-from');
const flagTo = document.getElementById('flag-to');

// Small map for flag country codes used by flagsapi (best-effort)
const flagMap = {
    USD: 'US',
    INR: 'IN',
    EUR: 'EU',
    AUD: 'AU'
};

// Demo fallback rates (used when network/API unavailable). These are approximate example values.
const demoBaseUSD = {
    USD: 1,
    INR: 80,
    EUR: 0.91,
    AUD: 1.62
};

function getFallbackRate(from, to) {
    // If either currency not in demo set, return null
    if (!demoBaseUSD[from] && from !== 'USD') return null;
    if (!demoBaseUSD[to] && to !== 'USD') return null;
    // rate from -> to = baseUSD[to] / baseUSD[from]
    const fromVal = demoBaseUSD[from] || (from === 'USD' ? 1 : null);
    const toVal = demoBaseUSD[to] || (to === 'USD' ? 1 : null);
    if (fromVal == null || toVal == null) return null;
    return toVal / fromVal;
}

const isFileProtocol = typeof window !== 'undefined' && window.location && window.location.protocol === 'file:';

function updateFlags() {
    const from = fromSelect.value;
    const to = toSelect.value;
    const fFrom = flagMap[from] || from.slice(0, 2);
    const fTo = flagMap[to] || to.slice(0, 2);
    flagFrom.src = `https://flagsapi.com/${fFrom}/flat/64.png`;
    flagTo.src = `https://flagsapi.com/${fTo}/flat/64.png`;
}

async function convert() {
    const amount = parseFloat(amountInput.value);
    const from = fromSelect.value;
    const to = toSelect.value;

    if (Number.isNaN(amount) || amount < 0) {
        msg.textContent = 'Please enter a valid non-negative amount.';
        return;
    }

    if (from === to) {
        msg.textContent = `${amount} ${from} = ${amount} ${to} (same currency)`;
        return;
    }

        msg.textContent = 'Fetching rate...';

        // If running from file://, skip network call and use fallback immediately
        if (isFileProtocol) {
            const fallbackRate = getFallbackRate(from, to);
            if (fallbackRate == null) {
                msg.textContent = 'No network and no fallback rate available for selected currencies.';
                return;
            }
            const converted = amount * fallbackRate;
            const fmt = converted < 0.01 ? converted.toFixed(6) : converted < 1 ? converted.toFixed(4) : converted.toFixed(2);
            msg.textContent = `${amount} ${from} = ${fmt} ${to} (demo rate used: 1 ${from} = ${fallbackRate.toFixed(4)} ${to})`;
            updateFlags();
            return;
        }

        try {
            // Use exchangerate.host for free rates. Example: https://api.exchangerate.host/convert?from=USD&to=INR&amount=1
            const url = `https://api.exchangerate.host/convert?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&amount=${encodeURIComponent(amount)}`;
            const res = await fetch(url);
            if (!res.ok) throw new Error(`Network error: ${res.status}`);
            const data = await res.json();
            if (!data || typeof data.result !== 'number') throw new Error('Unexpected response from rates API');

            const converted = data.result;
            // Show 4 decimal places for small values, else 2
            const fmt = converted < 0.01 ? converted.toFixed(6) : converted < 1 ? converted.toFixed(4) : converted.toFixed(2);
            const rate = data.info && data.info.rate ? data.info.rate : converted / amount;
            msg.textContent = `${amount} ${from} = ${fmt} ${to} (rate: 1 ${from} = ${rate} ${to})`;
            updateFlags();
        } catch (err) {
            console.error('Live fetch failed, falling back to demo rates:', err);
            // Try fallback
            const fallbackRate = getFallbackRate(from, to);
            if (fallbackRate == null) {
                msg.textContent = 'Conversion failed and no fallback available.';
                return;
            }
            const converted = amount * fallbackRate;
            const fmt = converted < 0.01 ? converted.toFixed(6) : converted < 1 ? converted.toFixed(4) : converted.toFixed(2);
            msg.textContent = `${amount} ${from} = ${fmt} ${to} (demo rate used: 1 ${from} = ${fallbackRate.toFixed(4)} ${to})`;
            updateFlags();
        }
}


// wire up events
convertBtn.addEventListener('click', convert);
fromSelect.addEventListener('change', updateFlags);
toSelect.addEventListener('change', updateFlags);

// initial UI
updateFlags();