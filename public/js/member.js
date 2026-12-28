document.addEventListener('DOMContentLoaded', () => {
    const $ = (id) => document.getElementById(id);
    const tbody = $('memberTableBody');
    if (!tbody) return;

    const form = $('memberForm');
    const formModal = $('formModal');
    const deleteModal = $('deleteMemberModal');
    const searchInput = $('memberSearchInput');
    const btnSubmit = $('btnSubmit');
    const btnDelete = $('btnConfirmDelete');

    let editId = null;   // null = tambah data
    let deleteId = null;
    let nomorRequest = 0;

    // Satu fungsi untuk semua fetch
    const api = async (url, method = 'GET', body) => {
        const res = await fetch(url, {
            method,
            headers: body ? { 'Content-Type': 'application/json' } : {},
            body: body ? JSON.stringify(body) : undefined
        }).catch(() => {
            throw new Error('Tidak dapat terhubung ke server.');
        });
        const hasil = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(hasil.pesan || `HTTP Error ${res.status}`);
        return hasil;
    };

    let timerToast;
    const toast = (pesan, gagal = false) => {
        const el = $('toast');
        el.textContent = pesan;
        el.className = `toast is-show${gagal ? ' toast--err' : ''}`;
        clearTimeout(timerToast);
        timerToast = setTimeout(() => el.classList.remove('is-show'), 3000);
    };

    // 5 UI state: idle, loading, success, empty, error
    const setState = (state, pesan = '') => {
        $('memberState').hidden = state === 'idle' || state === 'success';
        $('memberSpinner').hidden = state !== 'loading';
        $('btnRetry').hidden = state !== 'error';
        $('memberStateText').textContent = pesan;
    };

    const buatSel = (teks, kelas) => {
        const td = document.createElement('td');
        td.textContent = teks;
        if (kelas) td.className = kelas;
        return td;
    };

    const buatTombol = (label, kelas, aksi, m) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `btn-action ${kelas}`;
        btn.textContent = label;
        Object.assign(btn.dataset, { aksi, id: m.id, name: m.nama });
        return btn;
    };

    const tampilkan = (members) => {
        const fragment = document.createDocumentFragment();
        members.forEach((m, i) => {
            const tr = document.createElement('tr');
            const tanggal = new Date(`${m.tanggal_lahir}T00:00:00`)
                .toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

            const badge = document.createElement('span');
            badge.className = `badge-status badge-status--${m.status === 'Aktif' ? 'active' : 'inactive'}`;
            badge.textContent = m.status;
            const tdStatus = buatSel('', 'text-center');
            tdStatus.append(badge);

            const tdAksi = buatSel('', 'text-center');
            tdAksi.append(
                buatTombol('Edit', 'btn-action--edit', 'edit', m), ' ',
                buatTombol('Hapus', 'btn-action--delete', 'hapus', m)
            );

            tr.append(
                buatSel(i + 1, 'text-center'), buatSel(m.nama), buatSel(m.no_hp),
                buatSel(m.email || '-'), buatSel(m.jenis_kelamin), buatSel(tanggal),
                tdStatus, tdAksi
            );
            fragment.append(tr);
        });
        tbody.replaceChildren(fragment);
    };

    const muatMember = async () => {
        const nomor = ++nomorRequest;
        tbody.replaceChildren();
        $('memberCounter').textContent = '';
        setState('loading', 'Memuat data...');
        try {
            const q = encodeURIComponent(searchInput.value.trim());
            const { data } = await api(`/api/member?q=${q}`);
            if (nomor !== nomorRequest) return; // abaikan hasil pencarian lama
            tampilkan(data);
            $('memberCounter').textContent = `Menampilkan ${data.length} member`;
            setState(data.length ? 'success' : 'empty', data.length ? '' : 'Data member tidak ditemukan.');
        } catch (err) {
            if (nomor === nomorRequest) setState('error', err.message);
        }
    };

    // Live search dengan debounce
    let timerCari;
    searchInput.addEventListener('input', () => {
        clearTimeout(timerCari);
        timerCari = setTimeout(muatMember, 400);
    });
    $('btnRetry').addEventListener('click', muatMember);

    // Validasi Regex real-time
    const rules = [
        {
            id: 'nama',
            regex: /^[a-zA-Z\s'.]{3,60}$/,
            message: 'Nama harus 3-60 karakter dan hanya boleh berisi huruf/spasi.'
        },
        {
            id: 'no_hp',
            regex: /^(08|\+628)[0-9]{8,12}$/,
            message: 'No. HP harus diawali 08/+628 (10-14 digit angka).'
        },
        {
            id: 'email',
            optional: true,
            regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            message: 'Format email tidak valid (contoh: nama@domain.com).'
        },
        {
            id: 'jenis_kelamin',
            regex: /^(Laki-laki|Perempuan)$/,
            message: 'Pilih jenis kelamin terlebih dahulu.',
            eventType: 'change'
        },
        {
            id: 'tanggal_lahir',
            regex: /^\d{4}-\d{2}-\d{2}$/,
            message: 'Pilih tanggal lahir yang valid.',
            eventType: 'change'
        },
        {
            id: 'status',
            regex: /^(Aktif|Nonaktif)$/,
            message: 'Pilih status keanggotaan.',
            eventType: 'change'
        }
    ];

    const validateField = (input, rule) => {
        const errorEl = document.getElementById(`error-${rule.id}`);
        const value = input.value.trim();

        if (rule.optional && value === '') {
            input.classList.remove('input-valid', 'input-invalid');
            if (errorEl) errorEl.textContent = '';
            return true;
        }

        if (!rule.regex.test(value)) {
            input.classList.remove('input-valid');
            input.classList.add('input-invalid');
            if (errorEl) errorEl.textContent = rule.message; // Anti-XSS: textContent
            return false;
        } else {
            input.classList.remove('input-invalid');
            input.classList.add('input-valid');
            if (errorEl) errorEl.textContent = '';
            return true;
        }
    };

    rules.forEach((rule) => {
        const input = $(rule.id);
        input.addEventListener(rule.eventType || 'input', () => validateField(input, rule));
    });

    const bukaForm = (member) => {
        editId = member ? member.id : null;
        form.reset();
        rules.forEach(({ id }) => {
            $(id).classList.remove('input-valid', 'input-invalid');
            $(`error-${id}`).textContent = '';
            if (member) $(id).value = member[id] || '';
        });
        $('formError').textContent = '';
        $('formTitle').textContent = member ? 'Edit Member' : 'Tambah Member';
        formModal.classList.add('is-open');
    };

    const tutupModal = () => {
        formModal.classList.remove('is-open');
        deleteModal.classList.remove('is-open');
    };

    $('btnTambah').addEventListener('click', () => bukaForm());
    $('btnCancelForm').addEventListener('click', tutupModal);
    $('btnCancelDelete').addEventListener('click', tutupModal);
    deleteModal.addEventListener('click', (e) => { if (e.target === deleteModal) tutupModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') tutupModal(); });

    // Event delegation untuk tombol Edit dan Hapus
    tbody.addEventListener('click', async (event) => {
        const btn = event.target.closest('button[data-aksi]');
        if (!btn) return;

        if (btn.dataset.aksi === 'hapus') {
            deleteId = btn.dataset.id;
            $('modalMemberName').textContent = btn.dataset.name;
            deleteModal.classList.add('is-open');
            return;
        }

        btn.disabled = true;
        btn.textContent = 'Memuat...';
        try {
            const { data } = await api(`/api/member/${btn.dataset.id}`);
            bukaForm(data);
        } catch (err) {
            toast(err.message, true);
        } finally {
            btn.disabled = false;
            btn.textContent = 'Edit';
        }
    });

    // Tambah (POST) dan edit (PUT)
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const valid = rules.map((rule) => validateField($(rule.id), rule)).every(Boolean);
        if (!valid) return;

        btnSubmit.disabled = true;
        btnSubmit.textContent = 'Menyimpan...';
        $('formError').textContent = '';
        try {
            const url = editId ? `/api/member/${editId}` : '/api/member';
            const hasil = await api(url, editId ? 'PUT' : 'POST', Object.fromEntries(new FormData(form)));
            tutupModal();
            toast(hasil.pesan);
            await muatMember();
        } catch (err) {
            $('formError').textContent = `${err.message} Klik Simpan untuk mencoba lagi.`;
        } finally {
            btnSubmit.disabled = false;
            btnSubmit.textContent = 'Simpan Data';
        }
    });

    btnDelete.addEventListener('click', async () => {
        btnDelete.disabled = true;
        try {
            const hasil = await api(`/api/member/${deleteId}`, 'DELETE');
            toast(hasil.pesan);
            await muatMember();
        } catch (err) {
            toast(err.message, true);
        } finally {
            tutupModal();
            btnDelete.disabled = false;
        }
    });

    muatMember();
});
