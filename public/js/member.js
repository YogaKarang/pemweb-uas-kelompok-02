document.addEventListener('DOMContentLoaded', () => {
    // =====================================================
    // 1. CUSTOM MODAL & EVENT DELEGATION (member-list.ejs)
    // =====================================================
    const tbody = document.getElementById('memberTableBody');
    const modal = document.getElementById('deleteMemberModal');
    const modalMemberName = document.getElementById('modalMemberName');
    const btnCancelDelete = document.getElementById('btnCancelDelete');
    const deleteForm = document.getElementById('deleteMemberForm');

    const openModal = (actionUrl, memberName) => {
        if (!modal) return;
        deleteForm.setAttribute('action', actionUrl);
        modalMemberName.textContent = memberName || 'member ini';
        modal.classList.add('is-open');
    };

    const closeModal = () => {
        if (!modal) return;
        modal.classList.remove('is-open');
    };

    // Event Delegation di <tbody> pakai closest()
    if (tbody) {
        tbody.addEventListener('click', (event) => {
            const deleteBtn = event.target.closest('.btn-delete-member');
            if (!deleteBtn) return;

            event.preventDefault();
            const actionUrl = deleteBtn.dataset.action;
            const memberName = deleteBtn.dataset.name;
            openModal(actionUrl, memberName);
        });
    }

    // Tutup modal: tombol Batal
    if (btnCancelDelete) {
        btnCancelDelete.addEventListener('click', closeModal);
    }

    // Tutup modal: klik area gelap di luar modal-box
    if (modal) {
        modal.addEventListener('click', (event) => {
            if (event.target === modal) {
                closeModal();
            }
        });
    }

    // Tutup modal: tombol keyboard Escape
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && modal && modal.classList.contains('is-open')) {
            closeModal();
        }
    });

    // =====================================================
    // 2. LIVE SEARCH & PENGHITUNG DATA (member-list.ejs)
    // =====================================================
    const searchInput = document.getElementById('memberSearchInput');
    const counterEl = document.getElementById('memberCounter');

    const updateFilterAndCounter = () => {
        if (!tbody) return;
        const rows = Array.from(tbody.querySelectorAll('tr.member-row'));
        const keyword = searchInput ? searchInput.value.trim().toLowerCase() : '';
        let visibleCount = 0;

        rows.forEach((row) => {
            const rowText = row.textContent.toLowerCase();
            const isMatch = rowText.includes(keyword);
            row.style.display = isMatch ? '' : 'none';
            if (isMatch) visibleCount++;
        });

        if (counterEl) {
            counterEl.textContent = `Menampilkan ${visibleCount} dari ${rows.length} member`;
        }
    };

    if (searchInput) {
        searchInput.addEventListener('input', updateFilterAndCounter);
    }
    updateFilterAndCounter();

    // =====================================================
    // 3. VALIDASI FORM REAL-TIME REGEX (member-form.ejs)
    // =====================================================
    const memberForm = document.getElementById('memberForm');
    if (memberForm) {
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
            const input = document.getElementById(rule.id);
            if (!input) return;
            input.addEventListener(rule.eventType || 'input', () => validateField(input, rule));
        });

        memberForm.addEventListener('submit', (event) => {
            let isAllValid = true;
            rules.forEach((rule) => {
                const input = document.getElementById(rule.id);
                if (input && !validateField(input, rule)) {
                    isAllValid = false;
                }
            });

            if (!isAllValid) {
                event.preventDefault();
            }
        });
    }
});
