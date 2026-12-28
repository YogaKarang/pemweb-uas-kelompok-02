document.addEventListener('DOMContentLoaded', () => {
  const API_BASE = '/api/paket';
  const toastEl = document.getElementById('paketToast');
  let toastTimer = null;

  const showToast = (message, type = 'info') => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.remove('is-error', 'is-success');
    if (type === 'error') toastEl.classList.add('is-error');
    if (type === 'success') toastEl.classList.add('is-success');
    toastEl.classList.add('is-show');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-show');
    }, 3200);
  };

  const formatRupiah = (value) => {
    const num = Number(value);
    if (!Number.isFinite(num) || num < 0) return '-';
    return `Rp ${num.toLocaleString('id-ID')}`;
  };

  // 1. Halaman Daftar Paket (paket-list.ejs)
  const tableBody = document.getElementById('paketTableBody');
  const searchInput = document.getElementById('paketSearch');
  const statusFilter = document.getElementById('paketStatusFilter');
  const countShown = document.getElementById('paketCountShown');
  const countTotal = document.getElementById('paketCountTotal');

  const deleteModal = document.getElementById('paketDeleteModal');
  const deleteInfoText = document.getElementById('paketDeleteInfo');
  const confirmDeleteBtn = document.getElementById('btnConfirmDeletePaket');
  let pendingDeleteId = null;
  let pendingDeleteName = '';

  const detailModal = document.getElementById('paketDetailModal');
  const detailNama = document.getElementById('detailNamaPaket');
  const detailDurasi = document.getElementById('detailDurasi');
  const detailHarga = document.getElementById('detailHarga');
  const detailStatus = document.getElementById('detailStatusPaket');
  const detailDeskripsi = document.getElementById('detailDeskripsi');

  let currentRows = [];
  let searchTimer = null;
  let requestSeq = 0;

  const openModal = (modalEl) => {
    if (!modalEl) return;
    modalEl.classList.add('is-open');
    modalEl.setAttribute('aria-hidden', 'false');
  };

  const closeModal = (modalEl) => {
    if (!modalEl) return;
    modalEl.classList.remove('is-open');
    modalEl.setAttribute('aria-hidden', 'true');
  };

  const closeAllModals = () => {
    closeModal(deleteModal);
    closeModal(detailModal);
    pendingDeleteId = null;
    pendingDeleteName = '';
  };

  document.querySelectorAll('.paket-modal-overlay').forEach((overlay) => {
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay || event.target.closest('[data-modal-close]')) {
        closeAllModals();
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeAllModals();
    }
  });

  const renderStateRow = (className, text, withRetry = false) => {
    if (!tableBody) return;
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 7;
    td.className = className;

    if (className === 'paket-state-loading') {
      const spinner = document.createElement('span');
      spinner.className = 'paket-spinner';
      spinner.setAttribute('aria-hidden', 'true');
      td.appendChild(spinner);
    }

    const msg = document.createElement('span');
    msg.textContent = text;
    td.appendChild(msg);

    if (withRetry) {
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'paket-retry-btn js-btn-retry';
      retryBtn.textContent = 'Coba Lagi';
      td.appendChild(retryBtn);
    }

    tr.appendChild(td);
    tableBody.replaceChildren(tr);
  };

  const createActionIcon = (iconClass) => {
    const icon = document.createElement('i');
    icon.className = iconClass;
    return icon;
  };

  const renderTableRows = (rows) => {
    if (!tableBody) return;
    const selectedStatus = statusFilter?.value || 'Semua';
    const filtered = rows.filter(
      (item) => selectedStatus === 'Semua' || item.status === selectedStatus
    );

    if (countShown) countShown.textContent = String(filtered.length);
    if (countTotal) countTotal.textContent = String(rows.length);

    if (filtered.length === 0) {
      const hasQuery = Boolean((searchInput?.value || '').trim());
      const emptyMessage =
        hasQuery || selectedStatus !== 'Semua'
          ? 'Tidak ada data paket yang cocok dengan pencarian atau filter.'
          : 'Belum ada data paket keanggotaan terdaftar.';
      renderStateRow('paket-state-empty', emptyMessage, false);
      return;
    }

    const fragment = document.createDocumentFragment();

    filtered.forEach((p, index) => {
      const displayHarga = formatRupiah(p.harga);
      const displayDeskripsi = p.deskripsi ? String(p.deskripsi) : '-';

      const tr = document.createElement('tr');
      tr.setAttribute('data-paket-row', '');
      tr.dataset.id = String(p.id);
      tr.dataset.nama = p.nama_paket || '';
      tr.dataset.durasi = String(p.durasi_hari ?? '');
      tr.dataset.harga = displayHarga;
      tr.dataset.deskripsi = displayDeskripsi;
      tr.dataset.status = p.status || '';

      // No
      const tdNo = document.createElement('td');
      tdNo.style.textAlign = 'center';
      tdNo.className = 'js-row-number';
      tdNo.textContent = String(index + 1);
      tr.appendChild(tdNo);

      // Nama Paket
      const tdNama = document.createElement('td');
      const strongNama = document.createElement('strong');
      strongNama.textContent = p.nama_paket || '-';
      tdNama.appendChild(strongNama);
      tr.appendChild(tdNama);

      // Durasi
      const tdDurasi = document.createElement('td');
      tdDurasi.appendChild(createActionIcon('fa-solid fa-clock text-muted'));
      tdDurasi.appendChild(document.createTextNode(` ${p.durasi_hari} hari`));
      tr.appendChild(tdDurasi);

      // Harga
      const tdHarga = document.createElement('td');
      tdHarga.className = 'paket-price';
      tdHarga.textContent = displayHarga;
      tr.appendChild(tdHarga);

      // Deskripsi
      const tdDesk = document.createElement('td');
      tdDesk.style.maxWidth = '280px';
      tdDesk.textContent = displayDeskripsi;
      tr.appendChild(tdDesk);

      // Status
      const tdStatus = document.createElement('td');
      tdStatus.style.textAlign = 'center';
      const badge = document.createElement('span');
      badge.className =
        p.status === 'Aktif'
          ? 'badge-status badge-status--active'
          : 'badge-status badge-status--inactive';
      badge.textContent = p.status || 'Nonaktif';
      tdStatus.appendChild(badge);
      tr.appendChild(tdStatus);

      // Aksi
      const tdAksi = document.createElement('td');
      tdAksi.style.textAlign = 'center';
      const actions = document.createElement('div');
      actions.className = 'paket-actions';

      const btnDetail = document.createElement('button');
      btnDetail.type = 'button';
      btnDetail.className = 'btn-action btn-action--detail js-btn-detail';
      btnDetail.title = 'Lihat Detail';
      btnDetail.appendChild(createActionIcon('fa-solid fa-eye'));
      btnDetail.appendChild(document.createTextNode(' Detail'));

      const linkEdit = document.createElement('a');
      linkEdit.href = `/paket/edit/${encodeURIComponent(p.id)}`;
      linkEdit.className = 'btn-action btn-action--edit';
      linkEdit.title = 'Edit Data';
      linkEdit.appendChild(createActionIcon('fa-solid fa-pen-to-square'));
      linkEdit.appendChild(document.createTextNode(' Edit'));

      const btnDelete = document.createElement('button');
      btnDelete.type = 'button';
      btnDelete.className = 'btn-action btn-action--delete js-btn-delete';
      btnDelete.title = 'Hapus Data';
      btnDelete.appendChild(createActionIcon('fa-solid fa-trash'));
      btnDelete.appendChild(document.createTextNode(' Hapus'));

      actions.appendChild(btnDetail);
      actions.appendChild(linkEdit);
      actions.appendChild(btnDelete);
      tdAksi.appendChild(actions);
      tr.appendChild(tdAksi);

      fragment.appendChild(tr);
    });

    tableBody.replaceChildren(fragment);
  };

  const fetchPaketList = async (keyword = '') => {
    if (!tableBody) return;
    const seq = ++requestSeq;
    renderStateRow('paket-state-loading', 'Memuat data paket...', false);

    try {
      const q = keyword.trim();
      const url = q ? `${API_BASE}?q=${encodeURIComponent(q)}` : API_BASE;
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok || payload.sukses === false) {
        throw new Error(payload.pesan || 'Gagal memuat data paket.');
      }

      if (seq !== requestSeq) return;
      currentRows = Array.isArray(payload.data) ? payload.data : [];
      renderTableRows(currentRows);
    } catch (err) {
      if (seq !== requestSeq) return;
      console.error('[PAKET FETCH]', err);
      if (countShown) countShown.textContent = '0';
      if (countTotal) countTotal.textContent = '0';
      renderStateRow(
        'paket-state-error',
        err.message || 'Gagal terhubung ke server. Silakan coba lagi.',
        true
      );
    }
  };

  if (tableBody) {
    tableBody.addEventListener('click', (event) => {
      const retryBtn = event.target.closest('.js-btn-retry');
      if (retryBtn) {
        fetchPaketList(searchInput?.value || '');
        return;
      }

      const detailBtn = event.target.closest('.js-btn-detail');
      if (detailBtn) {
        const row = detailBtn.closest('tr[data-paket-row]');
        if (!row) return;

        if (detailNama) detailNama.textContent = row.dataset.nama || '-';
        if (detailDurasi) {
          detailDurasi.textContent = row.dataset.durasi
            ? `${row.dataset.durasi} hari`
            : '-';
        }
        if (detailHarga) detailHarga.textContent = row.dataset.harga || '-';
        if (detailStatus) detailStatus.textContent = row.dataset.status || '-';
        if (detailDeskripsi) {
          detailDeskripsi.textContent = row.dataset.deskripsi || '-';
        }

        openModal(detailModal);
        return;
      }

      const deleteBtn = event.target.closest('.js-btn-delete');
      if (deleteBtn) {
        event.preventDefault();
        const row = deleteBtn.closest('tr[data-paket-row]');
        if (!row) return;

        let id = row.dataset.id;
        if (!id) {
          const form = deleteBtn.closest('form');
          const match = (form?.getAttribute('action') || '').match(/(\d+)$/);
          id = match ? match[1] : '';
        }
        if (!id) return;

        pendingDeleteId = id;
        pendingDeleteName = row.dataset.nama || 'paket ini';
        if (deleteInfoText) {
          deleteInfoText.textContent = `Hapus paket "${pendingDeleteName}"? Data yang dihapus tidak bisa dikembalikan.`;
        }
        openModal(deleteModal);
      }
    });

    fetchPaketList('');
  }

  if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener('click', async () => {
      if (!pendingDeleteId) return;
      const targetId = pendingDeleteId;
      const originalText = confirmDeleteBtn.textContent;

      confirmDeleteBtn.disabled = true;
      confirmDeleteBtn.textContent = 'Menghapus...';

      try {
        const res = await fetch(`${API_BASE}/${encodeURIComponent(targetId)}`, {
          method: 'DELETE',
          headers: { Accept: 'application/json' },
        });
        const payload = await res.json().catch(() => ({}));

        if (!res.ok || payload.sukses === false) {
          throw new Error(payload.pesan || 'Gagal menghapus paket.');
        }

        closeAllModals();
        currentRows = currentRows.filter((item) => String(item.id) !== String(targetId));
        renderTableRows(currentRows);
        showToast(payload.pesan || 'Paket membership berhasil dihapus.', 'success');
      } catch (err) {
        showToast(err.message || 'Gagal menghapus paket.', 'error');
      } finally {
        confirmDeleteBtn.disabled = false;
        confirmDeleteBtn.textContent = originalText;
      }
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        fetchPaketList(searchInput.value || '');
      }, 300);
    });
  }

  if (statusFilter) {
    statusFilter.addEventListener('change', () => {
      renderTableRows(currentRows);
    });
  }

  // 2. Halaman Form Paket (paket-form.ejs)
  const paketForm = document.getElementById('paketForm');
  if (paketForm) {
    const fields = {
      nama_paket: document.getElementById('nama_paket'),
      durasi_hari: document.getElementById('durasi_hari'),
      harga: document.getElementById('harga'),
      status: document.getElementById('status'),
      deskripsi: document.getElementById('deskripsi'),
    };

    const errorEls = {
      nama_paket: document.getElementById('err_nama_paket'),
      durasi_hari: document.getElementById('err_durasi_hari'),
      harga: document.getElementById('err_harga'),
      status: document.getElementById('err_status'),
      deskripsi: document.getElementById('err_deskripsi'),
    };

    const charCountEl = document.getElementById('deskripsiCharCount');
    const submitBtn = paketForm.querySelector('button[type="submit"]');

    const previewEls = {
      nama: document.getElementById('previewNamaPaket'),
      durasi: document.getElementById('previewDurasi'),
      harga: document.getElementById('previewHarga'),
      status: document.getElementById('previewStatusPaket'),
      deskripsi: document.getElementById('previewDeskripsi'),
    };

    const validators = {
      nama_paket: (val) => {
        const trimmed = val.trim();
        if (!trimmed) {
          return { valid: false, message: 'Nama paket wajib diisi.' };
        }
        return {
          valid: /^[a-zA-Z0-9\s/&.,()-]{3,60}$/.test(trimmed),
          message: 'Gunakan 3–60 karakter (huruf, angka, spasi, atau / & . , -).',
        };
      },
      durasi_hari: (val) => ({
        valid: /^[1-9]\d{0,3}$/.test(val.trim()),
        message: 'Durasi harus bilangan bulat positif (minimal 1 hari).',
      }),
      harga: (val) => ({
        valid: /^\d+(\.\d{1,2})?$/.test(val.trim()) && Number(val) >= 0,
        message: 'Masukkan harga berupa angka valid (minimal 0).',
      }),
      status: (val) => ({
        valid: /^(Aktif|Nonaktif)$/.test(val.trim()),
        message: 'Pilih status paket yang valid.',
      }),
      deskripsi: (val) => ({
        valid: val.length <= 300,
        message: 'Deskripsi maksimal 300 karakter.',
      }),
    };

    const validateField = (key) => {
      const inputEl = fields[key];
      const errEl = errorEls[key];
      if (!inputEl || !errEl) return true;

      const { valid, message } = validators[key](inputEl.value || '');
      inputEl.classList.remove('is-valid', 'is-invalid');

      if (key === 'deskripsi' && !inputEl.value.trim()) {
        errEl.textContent = '';
        return true;
      }

      if (valid) {
        inputEl.classList.add('is-valid');
        errEl.textContent = '';
      } else {
        inputEl.classList.add('is-invalid');
        errEl.textContent = message;
      }
      return valid;
    };

    const updateLivePreview = () => {
      if (previewEls.nama && fields.nama_paket) {
        previewEls.nama.textContent = fields.nama_paket.value.trim() || '-';
      }
      if (previewEls.durasi && fields.durasi_hari) {
        const d = fields.durasi_hari.value.trim();
        previewEls.durasi.textContent = d ? `${d} hari` : '-';
      }
      if (previewEls.harga && fields.harga) {
        const h = fields.harga.value.trim();
        previewEls.harga.textContent = h !== '' ? formatRupiah(h) : '-';
      }
      if (previewEls.status && fields.status) {
        previewEls.status.textContent = fields.status.value || '-';
      }
      if (previewEls.deskripsi && fields.deskripsi) {
        previewEls.deskripsi.textContent = fields.deskripsi.value.trim() || '-';
      }
      if (charCountEl && fields.deskripsi) {
        charCountEl.textContent = `${fields.deskripsi.value.length} / 300 karakter`;
      }
    };

    Object.keys(fields).forEach((key) => {
      const el = fields[key];
      if (!el) return;
      const eventName = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(eventName, () => {
        validateField(key);
        updateLivePreview();
      });
    });

    paketForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      let allValid = true;
      let firstInvalidEl = null;

      Object.keys(fields).forEach((key) => {
        const ok = validateField(key);
        if (!ok) {
          allValid = false;
          if (!firstInvalidEl) firstInvalidEl = fields[key];
        }
      });

      if (!allValid) {
        showToast('Periksa kembali kolom yang masih bertanda merah.', 'error');
        if (firstInvalidEl) firstInvalidEl.focus();
        return;
      }

      const rawAction = paketForm.getAttribute('action') || '';
      const editMatch = rawAction.match(/\/paket\/edit\/(\d+)/);
      const apiUrl =
        paketForm.dataset.apiUrl ||
        (editMatch ? `${API_BASE}/${editMatch[1]}` : API_BASE);
      const apiMethod =
        paketForm.dataset.apiMethod || (editMatch ? 'PUT' : 'POST');

      const bodyData = {
        nama_paket: fields.nama_paket?.value.trim() || '',
        durasi_hari: Number(fields.durasi_hari?.value.trim() || 0),
        harga: Number(fields.harga?.value.trim() || 0),
        status: fields.status?.value || 'Aktif',
        deskripsi: fields.deskripsi?.value.trim() || '',
      };

      const originalBtnText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Menyimpan...';
      }

      try {
        const res = await fetch(apiUrl, {
          method: apiMethod,
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(bodyData),
        });

        const payload = await res.json().catch(() => ({}));
        if (!res.ok || payload.sukses === false) {
          throw new Error(payload.pesan || 'Gagal menyimpan data paket.');
        }

        showToast(
          payload.pesan || 'Data paket berhasil disimpan.',
          'success'
        );

        if (apiMethod === 'POST') {
          paketForm.reset();
          Object.keys(fields).forEach((key) => {
            fields[key]?.classList.remove('is-valid', 'is-invalid');
            if (errorEls[key]) errorEls[key].textContent = '';
          });
          updateLivePreview();
        }
      } catch (err) {
        showToast(err.message || 'Gagal terhubung ke server.', 'error');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalBtnText;
        }
      }
    });

    updateLivePreview();
  }
});