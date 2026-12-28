document.addEventListener('DOMContentLoaded', () => {
  const widget = document.getElementById('gymWeatherWidget');
  if (!widget) return;

  const API_URL =
    'https://api.open-meteo.com/v1/forecast?latitude=-8.65&longitude=115.22&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=Asia%2FMakassar';

  const describeWeather = (code) => {
    if (code === 0) return { label: 'Cerah', icon: 'fa-sun', outdoorOk: true };
    if ([1, 2, 3].includes(code)) return { label: 'Berawan', icon: 'fa-cloud-sun', outdoorOk: true };
    if ([45, 48].includes(code)) return { label: 'Berkabut', icon: 'fa-smog', outdoorOk: true };
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) {
      return { label: 'Hujan', icon: 'fa-cloud-rain', outdoorOk: false };
    }
    if ([95, 96, 99].includes(code)) {
      return { label: 'Badai Petir', icon: 'fa-cloud-bolt', outdoorOk: false };
    }
    return { label: 'Normal', icon: 'fa-cloud', outdoorOk: true };
  };

  const renderLoading = () => {
    const left = document.createElement('div');
    left.className = 'weather-info-left';

    const spinner = document.createElement('div');
    spinner.className = 'weather-spinner';

    const textWrap = document.createElement('div');
    const title = document.createElement('p');
    title.className = 'weather-label';
    title.textContent = 'Info Cuaca Latihan — Denpasar';

    const status = document.createElement('p');
    status.className = 'weather-main-text';
    status.textContent = 'Memuat data cuaca dari Open-Meteo...';

    textWrap.append(title, status);
    left.append(spinner, textWrap);
    widget.replaceChildren(left);
  };

  const renderError = (message) => {
    const left = document.createElement('div');
    left.className = 'weather-info-left';

    const iconBox = document.createElement('div');
    iconBox.className = 'weather-icon-box';
    const icon = document.createElement('i');
    icon.className = 'fa-solid fa-wifi';
    iconBox.append(icon);

    const textWrap = document.createElement('div');
    const title = document.createElement('p');
    title.className = 'weather-label';
    title.textContent = 'Info Cuaca Latihan — Denpasar';

    const errText = document.createElement('p');
    errText.className = 'weather-error-text';
    errText.textContent = message || 'Gagal memuat cuaca. Periksa koneksi internet Anda.';

    textWrap.append(title, errText);
    left.append(iconBox, textWrap);

    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'weather-retry-btn';
    retryBtn.textContent = 'Coba Lagi';
    retryBtn.addEventListener('click', loadWeather);

    widget.replaceChildren(left, retryBtn);
  };

  const renderSuccess = (current) => {
    const temp = current?.temperature_2m;
    const humidity = current?.relative_humidity_2m;
    const wind = current?.wind_speed_10m;
    const info = describeWeather(Number(current?.weather_code));

    const left = document.createElement('div');
    left.className = 'weather-info-left';

    const iconBox = document.createElement('div');
    iconBox.className = 'weather-icon-box';
    const icon = document.createElement('i');
    icon.className = `fa-solid ${info.icon}`;
    iconBox.append(icon);

    const textWrap = document.createElement('div');
    const title = document.createElement('p');
    title.className = 'weather-label';
    title.textContent = 'Info Cuaca Latihan — Denpasar (Open-Meteo)';

    const mainText = document.createElement('p');
    mainText.className = 'weather-main-text';
    mainText.textContent = info.label;

    const tip = document.createElement('p');
    tip.className = 'weather-tip';
    tip.textContent = info.outdoorOk
      ? 'Kondisi mendukung untuk latihan indoor maupun sesi pemanasan outdoor.'
      : 'Sedang kurang mendukung di luar, disarankan fokus latihan indoor hari ini.';

    textWrap.append(title, mainText, tip);
    left.append(iconBox, textWrap);

    const right = document.createElement('div');
    right.className = 'weather-meta-right';

    const tempEl = document.createElement('span');
    tempEl.className = 'weather-temp';
    tempEl.textContent = temp !== undefined ? `${Math.round(Number(temp))}°C` : '-';

    const humPill = document.createElement('span');
    humPill.className = 'weather-pill';
    humPill.textContent = humidity !== undefined ? `Kelembapan ${humidity}%` : 'Kelembapan -';

    const windPill = document.createElement('span');
    windPill.className = 'weather-pill';
    windPill.textContent = wind !== undefined ? `Angin ${wind} km/j` : 'Angin -';

    right.append(tempEl, humPill, windPill);
    widget.replaceChildren(left, right);
  };

  async function loadWeather() {
    renderLoading();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);

    try {
      const res = await fetch(API_URL, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`Layanan cuaca merespons HTTP ${res.status}.`);
      }

      const payload = await res.json();
      if (!payload || !payload.current) {
        throw new Error('Format data cuaca tidak valid.');
      }

      renderSuccess(payload.current);
    } catch (err) {
      const message =
        err.name === 'AbortError'
          ? 'Permintaan cuaca melebihi batas waktu. Coba lagi nanti.'
          : 'Layanan cuaca sedang tidak dapat diakses (offline/koneksi terputus).';
      renderError(message);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  loadWeather();
});