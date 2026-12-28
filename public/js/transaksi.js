(() => {
  'use strict';

  const API_BASE = '/api/transaksi';
  const TOAST_DURATION_MS = 3200;
  let toastTimer = null;

  function showToast(message, isError = false) {
    const toast = document.getElementById('trxToast');
    const toastMsg = document.getElementById('trxToastMessage');
    if (!toast || !toastMsg) return;

    toastMsg.textContent = String(message || '');
    toast.classList.toggle('is-error', Boolean(isError));
    toast.classList.add('is-visible');

    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
    }, TOAST_DURATION_MS);
  }

  function formatRupiah(amount) {
    const num = Number(amount);
    if (!Number.isFinite(num)) return 'Rp 0';
    return `Rp ${num.toLocaleString('id-ID')}`;
  }

  function formatTanggal(val) {
    if (!val) return '-';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val).slice(0, 10);
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  async function requestJson(url, options = {}) {
    const response = await fetch(url, {
      headers: { Accept: 'application/json', ...(options.headers || {}) },
      ...options
    });

    let payload = null;
    try {
      payload = await response.json();
    } catch (_) {
      payload = null;
    }

    if (!response.ok) {
      const msg = (payload && (payload.pesan || payload.message)) || `HTTP ${response.status}`;
      const error = new Error(msg);
      error.status = response.status;
      throw error;
    }

    return payload;
  }

  function initListPage() {
    const tbody = document.getElementById('transaksiTbody');
    const searchInput = document.getElementById('searchInput');
    const clearSearch = document.getElementById('clearSearch');
    const filterMetode = document.getElementById('filterMetode');
    const filterStatus = document.getElementById('filterStatus');
    const dataCounter = document.getElementById('dataCounter');

    const deleteModal = document.getElementById('deleteModal');
    const deleteModalDesc = document.getElementById('deleteModalDesc');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

    if (!tbody) return;

    let allRows = [];
    let pendingTarget = null;
    let lastFocusedTrigger = null;
    let isDeleting = false;

    function renderStateBox(type, message, withRetry = false) {
      const frag = document.createDocumentFragment();
      const tr = document.createElement('tr');
      tr.dataset.emptyRow = 'true';

      const td = document.createElement('td');
      td.colSpan = 8;
      td.className = 'text-center py-4';

      const box = document.createElement('div');
      box.className = type === 'error' ? 'trx-state-box trx-state-box--error' : 'trx-state-box';

      const text = document.createElement('p');
      text.textContent = message;
      box.appendChild(text);

      if (withRetry) {
        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'btn-hero-secondary js-retry-btn mt-2';
        retryBtn.textContent = 'Coba Lagi';
        box.appendChild(retryBtn);
      }

      td.appendChild(box);
      tr.appendChild(td);
      frag.appendChild(tr);
      tbody.replaceChildren(frag);
    }

    function renderLoadingSkeleton() {
      const frag = document.createDocumentFragment();
      for (let i = 0; i < 3; i += 1) {
        const tr = document.createElement('tr');
        tr.className = 'trx-skeleton-row';
        tr.dataset.emptyRow = 'true';
        for (let c = 0; c < 8; c += 1) {
          const td = document.createElement('td');
          const bar = document.createElement('div');
          bar.className = 'trx-skeleton-bar';
          td.appendChild(bar);
          tr.appendChild(td);
        }
        frag.appendChild(tr);
      }
      tbody.replaceChildren(frag);
      if (dataCounter) dataCounter.textContent = 'Memuat data transaksi...';
    }

    function buildRowElement(item, index) {
      const tr = document.createElement('tr');
      const memberLabel = item.nama_member || `Member #${item.id_member ?? '-'}`;
      const paketLabel = item.nama_paket || `Paket #${item.id_paket ?? '-'}`;
      const metodeText = item.metode_bayar || '-';
      const isLunas = String(item.status_bayar || '').toLowerCase() === 'lunas';

      tr.dataset.id = String(item.id ?? '');
      tr.dataset.member = memberLabel.toLowerCase();
      tr.dataset.metode = metodeText.toLowerCase();
      tr.dataset.status = isLunas ? 'lunas' : 'belum lunas';

      const tdNo = document.createElement('td');
      tdNo.className = 'text-center font-weight-bold';
      tdNo.style.color = '#94a3b8';
      tdNo.textContent = String(index + 1);

      const tdMember = document.createElement('td');
      tdMember.className = 'nama-member';
      const memberSpan = document.createElement('span');
      memberSpan.className = 'fw-semibold text-white';
      memberSpan.textContent = memberLabel;
      tdMember.appendChild(memberSpan);

      const tdPaket = document.createElement('td');
      const paketBadge = document.createElement('span');
      paketBadge.className = 'badge bg-info bg-opacity-10 text-info border border-info border-opacity-25 px-2 py-1 rounded';
      paketBadge.textContent = paketLabel;
      tdPaket.appendChild(paketBadge);

      const tdTanggal = document.createElement('td');
      tdTanggal.style.color = '#cbd5e1';
      tdTanggal.textContent = formatTanggal(item.tanggal_transaksi);

      const tdMetode = document.createElement('td');
      tdMetode.className = 'fw-medium text-white';
      tdMetode.textContent = metodeText;

      const tdTotal = document.createElement('td');
      tdTotal.className = 'fw-semibold text-info';
      tdTotal.textContent = formatRupiah(item.total_bayar);

      const tdStatus = document.createElement('td');
      tdStatus.className = 'text-center';
      const statusBadge = document.createElement('span');
      statusBadge.className = `badge-status ${isLunas ? 'badge-status--active' : 'badge-status--inactive'}`;
      statusBadge.textContent = isLunas ? 'Lunas' : 'Belum Lunas';
      tdStatus.appendChild(statusBadge);

      const tdAksi = document.createElement('td');
      tdAksi.className = 'text-center';

      const wrap = document.createElement('div');
      wrap.className = 'd-flex justify-content-center gap-2';

      const editLink = document.createElement('a');
      editLink.href = `/transaksi/edit/${encodeURIComponent(item.id)}`;
      editLink.className = 'btn-action btn-action--edit';
      editLink.textContent = 'Edit';

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-action btn-action--delete js-delete-trigger';
      delBtn.dataset.id = String(item.id ?? '');
      delBtn.dataset.memberName = memberLabel;
      delBtn.textContent = 'Hapus';

      wrap.append(editLink, delBtn);
      tdAksi.appendChild(wrap);

      tr.append(tdNo, tdMember, tdPaket, tdTanggal, tdMetode, tdTotal, tdStatus, tdAksi);
      return tr;
    }

    function applyClientFilters() {
      const keyword = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const metodeVal = (filterMetode ? filterMetode.value : '').trim().toLowerCase();
      const statusVal = (filterStatus ? filterStatus.value : '').trim().toLowerCase();

      const filtered = allRows.filter((item) => {
        const member = String(item.nama_member || item.id_member || '').toLowerCase();
        const paket = String(item.nama_paket || item.id_paket || '').toLowerCase();
        const metode = String(item.metode_bayar || '').toLowerCase();
        const status = String(item.status_bayar || '').toLowerCase();
        const idStr = String(item.id || '').toLowerCase();

        const matchQ =
          !keyword ||
          idStr.includes(keyword) ||
          member.includes(keyword) ||
          paket.includes(keyword) ||
          metode.includes(keyword) ||
          status.includes(keyword);

        const matchMetode = !metodeVal || metode === metodeVal;
        const matchStatus = !statusVal || status === statusVal;
        return matchQ && matchMetode && matchStatus;
      });

      if (clearSearch) {
        clearSearch.classList.toggle('is-hidden', keyword.length === 0);
      }

      if (filtered.length === 0) {
        renderStateBox('empty', 'Belum ada data transaksi yang cocok.');
        if (dataCounter) dataCounter.textContent = 'Menampilkan 0 data transaksi';
        return;
      }

      const frag = document.createDocumentFragment();
      filtered.forEach((item, idx) => frag.appendChild(buildRowElement(item, idx)));
      tbody.replaceChildren(frag);

      if (dataCounter) {
        dataCounter.textContent = `Menampilkan ${filtered.length} data transaksi`;
      }
    }

    async function loadTransactions() {
      renderLoadingSkeleton();
      const keyword = (searchInput ? searchInput.value : '').trim();
      const query = keyword ? `?q=${encodeURIComponent(keyword)}` : '';

      try {
        const payload = await requestJson(`${API_BASE}${query}`);
        allRows = Array.isArray(payload && payload.data) ? payload.data : [];
        applyClientFilters();
      } catch (err) {
        console.error(err);
        const isOffline = !navigator.onLine || err instanceof TypeError;
        const friendlyMsg = isOffline
          ? 'Koneksi terputus atau server tidak merespons. Periksa jaringan lalu coba lagi.'
          : 'Gagal memuat data transaksi. Silakan coba lagi.';

        renderStateBox('error', friendlyMsg, true);
        if (dataCounter) dataCounter.textContent = 'Gagal memuat data';
        showToast(friendlyMsg, true);
      }
    }

    function openDeleteModal(target, triggerBtn) {
      if (!deleteModal || !target) return;
      pendingTarget = target;
      lastFocusedTrigger = triggerBtn || null;

      if (deleteModalDesc) {
        deleteModalDesc.textContent = `Apakah Anda yakin ingin menghapus transaksi milik ${target.memberName}?`;
      }

      deleteModal.classList.add('is-open');
      deleteModal.setAttribute('aria-hidden', 'false');
      if (confirmDeleteBtn) confirmDeleteBtn.focus();
    }

    function closeDeleteModal() {
      if (!deleteModal) return;
      deleteModal.classList.remove('is-open');
      deleteModal.setAttribute('aria-hidden', 'true');
      pendingTarget = null;

      if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
        lastFocusedTrigger.focus();
        lastFocusedTrigger = null;
      }
    }

    let searchTimer = null;
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        if (searchTimer) window.clearTimeout(searchTimer);
        searchTimer = window.setTimeout(loadTransactions, 250);
      });
    }

    if (clearSearch) {
      clearSearch.addEventListener('click', () => {
        if (!searchInput) return;
        searchInput.value = '';
        loadTransactions();
        searchInput.focus();
      });
    }

    if (filterMetode) filterMetode.addEventListener('change', applyClientFilters);
    if (filterStatus) filterStatus.addEventListener('change', applyClientFilters);

    tbody.addEventListener('click', (event) => {
      const retryBtn = event.target.closest('.js-retry-btn');
      if (retryBtn) {
        loadTransactions();
        return;
      }

      const delBtn = event.target.closest('.js-delete-trigger');
      if (!delBtn || !tbody.contains(delBtn)) return;

      const form = delBtn.closest('form.trx-delete-form');
      const id = delBtn.dataset.id || (form && form.dataset.id) || '';
      const memberName =
        delBtn.dataset.memberName || (form && form.dataset.memberName) || 'transaksi ini';

      if (!id) return;
      openDeleteModal({ id, memberName }, delBtn);
    });

    if (deleteModal) {
      deleteModal.addEventListener('click', (event) => {
        if (event.target.closest('[data-modal-close="true"]')) {
          closeDeleteModal();
        }
      });
    }

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && deleteModal && deleteModal.classList.contains('is-open')) {
        closeDeleteModal();
      }
    });

    if (confirmDeleteBtn) {
      confirmDeleteBtn.addEventListener('click', async () => {
        if (!pendingTarget || isDeleting) return;
        isDeleting = true;
        confirmDeleteBtn.disabled = true;

        const targetId = pendingTarget.id;
        try {
          await requestJson(`${API_BASE}/${encodeURIComponent(targetId)}`, {
            method: 'DELETE'
          });
          allRows = allRows.filter((row) => String(row.id) !== String(targetId));
          closeDeleteModal();
          applyClientFilters();
          showToast('Transaksi berhasil dihapus.');
        } catch (err) {
          showToast(`Gagal menghapus: ${err.message}`, true);
        } finally {
          isDeleting = false;
          confirmDeleteBtn.disabled = false;
        }
      });
    }

    loadTransactions();
  }

  function initFormPage() {
    const form = document.getElementById('transaksiForm');
    if (!form) return;

    const idMember = document.getElementById('id_member');
    const idPaket = document.getElementById('id_paket');
    const tanggalInput = document.getElementById('tanggal_transaksi');
    const metodeSelect = document.getElementById('metode_bayar');
    const statusSelect = document.getElementById('status_bayar');
    const totalInput = document.getElementById('total_bayar');
    const submitBtn = form.querySelector('button[type="submit"]');

    const previewMember = document.getElementById('previewMember');
    const previewPaket = document.getElementById('previewPaket');
    const previewTanggal = document.getElementById('previewTanggal');
    const previewMeta = document.getElementById('previewMeta');
    const previewTotal = document.getElementById('previewTotal');

    const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
    const POSITIVE_INT_REGEX = /^[1-9]\d*$/;
    const ALLOWED_METODE = new Set(['Tunai', 'Transfer', 'QRIS']);
    const ALLOWED_STATUS = new Set(['Lunas', 'Belum Lunas']);

    let isSubmitting = false;

    function setFieldState(field, isValid, message = '') {
      if (!field) return;
      field.classList.toggle('is-valid', isValid);
      field.classList.toggle('is-invalid', !isValid);

      const errorEl = form.querySelector(`[data-error-for="${field.id}"]`);
      if (errorEl) errorEl.textContent = isValid ? '' : message;
    }

    function validateField(field) {
      if (!field) return true;
      const value = String(field.value || '').trim();

      switch (field.id) {
        case 'id_member':
        case 'id_paket': {
          const ok = POSITIVE_INT_REGEX.test(value);
          setFieldState(field, ok, 'Silakan pilih data yang valid.');
          return ok;
        }
        case 'tanggal_transaksi': {
          const ok = DATE_REGEX.test(value);
          setFieldState(field, ok, 'Tanggal harus berformat YYYY-MM-DD.');
          return ok;
        }
        case 'metode_bayar': {
          const ok = ALLOWED_METODE.has(value);
          setFieldState(field, ok, 'Pilih metode pembayaran yang valid.');
          return ok;
        }
        case 'status_bayar': {
          const ok = ALLOWED_STATUS.has(value);
          setFieldState(field, ok, 'Pilih status pembayaran yang valid.');
          return ok;
        }
        case 'total_bayar': {
          const ok = POSITIVE_INT_REGEX.test(value);
          setFieldState(field, ok, 'Total bayar harus angka bulat lebih dari 0.');
          return ok;
        }
        default:
          return true;
      }
    }

    function updatePreview() {
      const mOpt = idMember && idMember.selectedOptions[0];
      const pOpt = idPaket && idPaket.selectedOptions[0];

      if (previewMember) {
        previewMember.textContent = mOpt && mOpt.value ? mOpt.dataset.label || mOpt.textContent.trim() : '-';
      }
      if (previewPaket) {
        previewPaket.textContent = pOpt && pOpt.value ? pOpt.dataset.nama || pOpt.textContent.trim() : '-';
      }
      if (previewTanggal) previewTanggal.textContent = (tanggalInput && tanggalInput.value) || '-';
      if (previewMeta) {
        previewMeta.textContent = `${(metodeSelect && metodeSelect.value) || '-'} • ${(statusSelect && statusSelect.value) || '-'}`;
      }
      if (previewTotal) previewTotal.textContent = formatRupiah(totalInput ? Number(totalInput.value) : 0);
    }

    if (idPaket && totalInput) {
      idPaket.addEventListener('change', () => {
        const opt = idPaket.selectedOptions[0];
        const harga = opt ? Number(opt.dataset.harga || 0) : 0;
        if (harga > 0 && (!totalInput.value || Number(totalInput.value) === 0)) {
          totalInput.value = String(harga);
          validateField(totalInput);
        }
        validateField(idPaket);
        updatePreview();
      });
    }

    const fields = Array.from(form.querySelectorAll('.trx-field'));
    fields.forEach((field) => {
      const eventName = field.tagName === 'SELECT' ? 'change' : 'input';
      field.addEventListener(eventName, () => {
        validateField(field);
        updatePreview();
      });
      field.addEventListener('blur', () => validateField(field));
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (isSubmitting) return;

      let allValid = true;
      let firstInvalid = null;

      fields.forEach((field) => {
        const ok = validateField(field);
        if (!ok && allValid) firstInvalid = field;
        if (!ok) allValid = false;
      });

      if (!allValid) {
        showToast('Periksa kembali field yang masih belum valid.', true);
        if (firstInvalid && typeof firstInvalid.focus === 'function') firstInvalid.focus();
        return;
      }

      const mode = form.dataset.mode || (form.dataset.id ? 'edit' : 'create');
      const recordId = form.dataset.id || '';
      const url = mode === 'edit' && recordId ? `${API_BASE}/${encodeURIComponent(recordId)}` : API_BASE;
      const method = mode === 'edit' ? 'PUT' : 'POST';

      const body = {
        id_member: Number(idMember.value),
        id_paket: Number(idPaket.value),
        tanggal_transaksi: tanggalInput.value.trim(),
        metode_bayar: metodeSelect.value.trim(),
        status_bayar: statusSelect.value.trim(),
        total_bayar: Number(totalInput.value)
      };

      isSubmitting = true;
      if (submitBtn) submitBtn.disabled = true;

      try {
        await requestJson(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        showToast(mode === 'edit' ? 'Transaksi diperbarui.' : 'Transaksi ditambahkan.');
        window.setTimeout(() => {
          window.location.assign('/transaksi');
        }, 400);
      } catch (err) {
        showToast(`Gagal menyimpan: ${err.message}`, true);
      } finally {
        isSubmitting = false;
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    updatePreview();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initListPage();
    initFormPage();
  });
})();