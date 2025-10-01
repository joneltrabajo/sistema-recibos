// Polyfill para localStorage
if (!window.localStorage) {
    window.localStorage = {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {}
    };
}

const MONTHS = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const RecibosSystem = {
    data: null,
    floors: null,
    chart: null,
    currentYear: new Date().getFullYear(),
    pendingAction: null,
    pendingActionArgs: null,
    passwordAttempts: 0,
    maxAttempts: 3,
    lockoutUntil: null,
    lockoutDuration: 5 * 60 * 1000, // 5 minutos
    isRecoveryMode: false,

    init() {
        this.loadData();
        if (!this.data.config.username || !this.data.config.password || !this.data.config.phone) {
            this.data.config.username = 'master';
            this.data.config.password = '12345';
            this.data.config.phone = '945426574';
            this.saveData();
        }
        this.updateFloors();
        this.setupMonthOptions();
        this.setupEventListeners();
        this.updateDashboard();
        document.getElementById('luz-year').value = this.currentYear;
        document.getElementById('agua-year').value = this.currentYear;
        this.checkLogin();
    },

    checkLogin() {
        if (sessionStorage.getItem('loggedIn') !== 'true') {
            this.showLoginModal();
        } else {
            this.showMainContent();
        }
    },

    showLoginModal() {
        const modal = new bootstrap.Modal(document.getElementById('loginModal'), { backdrop: 'static', keyboard: false });
        document.getElementById('username-input').value = '';
        document.getElementById('login-password-input').value = '';
        modal.show();
    },

    login(event) {
        event.preventDefault();
        const form = document.getElementById('login-form');
        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }
        const username = document.getElementById('username-input').value;
        const password = document.getElementById('login-password-input').value;
        if (username === this.data.config.username && password === this.data.config.password) {
            sessionStorage.setItem('loggedIn', 'true');
            bootstrap.Modal.getInstance(document.getElementById('loginModal')).hide();
            this.showMainContent();
            this.showAlert('Inicio de sesión exitoso.', 'success', null);
        } else {
            this.showAlert('Usuario o contraseña incorrectos.', 'danger', null);
        }
        form.classList.remove('was-validated');
    },

    showMainContent() {
        document.getElementById('main-container').style.display = 'block';
        document.getElementById('logout-btn').style.display = 'block';
    },

    logout() {
        sessionStorage.removeItem('loggedIn');
        document.getElementById('main-container').style.display = 'none';
        document.getElementById('logout-btn').style.display = 'none';
        this.showLoginModal();
        this.showAlert('Sesión cerrada.', 'info', null);
    },

    showForgotPasswordModal() {
        bootstrap.Modal.getInstance(document.getElementById('loginModal')).hide();
        const modal = new bootstrap.Modal(document.getElementById('forgotPasswordModal'));
        document.getElementById('phone-input').value = '';
        modal.show();
    },

    recoverPassword(event) {
        event.preventDefault();
        const form = document.getElementById('forgot-password-form');
        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }
        const phone = document.getElementById('phone-input').value;
        if (phone === this.data.config.phone) {
            this.isRecoveryMode = true;
            bootstrap.Modal.getInstance(document.getElementById('forgotPasswordModal')).hide();
            this.showChangePasswordModal(true);
            this.showAlert('Número verificado. Proceda a cambiar la contraseña.', 'success', null);
        } else {
            this.showAlert('Número de celular incorrecto.', 'danger', null);
        }
        form.classList.remove('was-validated');
    },

    promptChangeUsername() {
        const modal = new bootstrap.Modal(document.getElementById('changeUsernameModal'));
        document.getElementById('current-password-for-username').value = '';
        document.getElementById('new-username-input').value = '';
        modal.show();
    },

    changeUsername(event) {
        event.preventDefault();
        const form = document.getElementById('change-username-form');
        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }
        const currentPassword = document.getElementById('current-password-for-username').value;
        const newUsername = this.sanitizeInput(document.getElementById('new-username-input').value.trim());
        if (currentPassword !== this.data.config.password) {
            this.showAlert('Contraseña actual incorrecta.', 'danger', 'config');
            return;
        }
        if (!newUsername) {
            this.showAlert('Por favor, ingrese un usuario válido.', 'danger', 'config');
            return;
        }
        this.data.config.username = newUsername;
        this.saveData();
        bootstrap.Modal.getInstance(document.getElementById('changeUsernameModal')).hide();
        this.showAlert('Usuario cambiado exitosamente. Inicie sesión nuevamente.', 'success', 'config');
        this.logout();
        form.classList.remove('was-validated');
    },

    promptChangePassword() {
        this.isRecoveryMode = false;
        this.showChangePasswordModal(false);
    },

    showChangePasswordModal(hideCurrentPassword) {
        const modal = new bootstrap.Modal(document.getElementById('changePasswordModal'));
        document.getElementById('current-password-input').value = '';
        document.getElementById('new-password-input').value = '';
        document.getElementById('confirm-new-password-input').value = '';
        document.getElementById('current-password-div').style.display = hideCurrentPassword ? 'none' : 'block';
        if (hideCurrentPassword) {
            document.getElementById('current-password-input').removeAttribute('required');
        } else {
            document.getElementById('current-password-input').setAttribute('required', '');
        }
        modal.show();
    },

    changePassword(event) {
        event.preventDefault();
        const form = document.getElementById('change-password-form');
        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }
        const currentPassword = document.getElementById('current-password-input').value;
        const newPassword = document.getElementById('new-password-input').value;
        const confirmNewPassword = document.getElementById('confirm-new-password-input').value;
        if (newPassword !== confirmNewPassword) {
            this.showAlert('Las nuevas contraseñas no coinciden.', 'danger', this.isRecoveryMode ? null : 'config');
            return;
        }
        if (!this.isRecoveryMode && currentPassword !== this.data.config.password) {
            this.showAlert('Contraseña actual incorrecta.', 'danger', 'config');
            return;
        }
        this.data.config.password = newPassword;
        this.saveData();
        bootstrap.Modal.getInstance(document.getElementById('changePasswordModal')).hide();
        this.showAlert('Contraseña cambiada exitosamente. Inicie sesión nuevamente.', 'success', this.isRecoveryMode ? null : 'config');
        this.logout();
        form.classList.remove('was-validated');
    },

    loadData() {
        try {
            const storedData = localStorage.getItem('recibosData');
            this.data = storedData ? JSON.parse(storedData) : { luz: {}, agua: {}, config: { floors: ['1', '2', '3'] } };
            if (!this.data.luz || !this.data.agua || !this.data.config || !Array.isArray(this.data.config.floors)) {
                throw new Error('Datos corruptos');
            }
            this.floors = this.data.config.floors;
        } catch (e) {
            this.showAlert('Error al cargar datos. Se inicializarán valores por defecto.', 'warning', null);
            this.data = { luz: {}, agua: {}, config: { floors: ['1', '2', '3'] } };
            this.floors = this.data.config.floors;
            this.saveData();
        }
    },

    saveData() {
        try {
            localStorage.setItem('recibosData', JSON.stringify(this.data));
            this.updateDashboard();
        } catch (e) {
            this.showAlert('Error al guardar datos en localStorage. Es posible que esté lleno.', 'danger', null);
        }
    },

    showAlert(message, type, tabId = null) {
        const alert = document.createElement('div');
        alert.className = `alert alert-${type} alert-dismissible fade show rounded-lg shadow-sm`;
        alert.role = 'alert';
        alert.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        `;
        const target = tabId ? document.getElementById(tabId) : document.getElementById('main-content') || document.body;
        target.insertBefore(alert, target.firstChild);
        setTimeout(() => alert.remove(), 5000);
    },

    validateNumberInput(value, fieldName, tabId) {
        const num = parseFloat(value);
        if (isNaN(num)) {
            this.showAlert(`El campo ${fieldName} debe ser un número válido.`, 'danger', tabId);
            return false;
        }
        if (fieldName !== 'Consumo Anterior' && fieldName !== 'Consumo Actual' && num < 0) {
            this.showAlert(`El campo ${fieldName} debe ser un número no negativo.`, 'danger', tabId);
            return false;
        }
        return true;
    },

    sanitizeInput(input) {
        return input.replace(/[<>&"']/g, '');
    },

    updateFloors() {
        const floorOptions = this.floors.map(f => `<option value="${f}">Piso ${f}</option>`).join('');
        document.getElementById('luz-floor').innerHTML = '<option value="" disabled selected>Seleccione un piso</option>' + floorOptions;
        document.getElementById('agua-floor').innerHTML = '<option value="" disabled selected>Seleccione un piso</option>' + floorOptions;
        document.getElementById('report-floor').innerHTML = '<option value="">Todos los Pisos</option>' + floorOptions;
        const list = document.getElementById('floor-list');
        list.innerHTML = this.floors.map(f => `
            <li class="list-group-item flex justify-between items-center">
                Piso ${f}
                <button class="btn btn-sm btn-danger" onclick="RecibosSystem.promptPassword('removeFloor', ['${f}'])">Eliminar</button>
            </li>
        `).join('');
        this.updateDashboard();
    },

    setupMonthOptions() {
        const monthOptions = MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
        document.getElementById('luz-month').innerHTML = '<option value="" disabled selected>Seleccione un mes</option>' + monthOptions;
        document.getElementById('agua-month').innerHTML = '<option value="" disabled selected>Seleccione un mes</option>' + monthOptions;
    },

    promptPassword(action, args = []) {
        if (this.lockoutUntil && Date.now() < this.lockoutUntil) {
            const remaining = Math.ceil((this.lockoutUntil - Date.now()) / 1000 / 60);
            this.showAlert(`Demasiados intentos fallidos. Intente de nuevo en ${remaining} minuto(s).`, 'danger', 'report');
            return;
        }
        this.pendingAction = action;
        this.pendingActionArgs = args;
        const modal = new bootstrap.Modal(document.getElementById('passwordModal'));
        document.getElementById('password-input').value = '';
        modal.show();
    },

    verifyPassword(event) {
        event.preventDefault();
        const form = document.getElementById('password-form');
        const passwordInput = document.getElementById('password-input');
        const password = passwordInput.value;

        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }

        if (this.lockoutUntil && Date.now() < this.lockoutUntil) {
            const remaining = Math.ceil((this.lockoutUntil - Date.now()) / 1000 / 60);
            this.showAlert(`Demasiados intentos fallidos. Intente de nuevo en ${remaining} minuto(s).`, 'danger', 'report');
            return;
        }

        if (password === this.data.config.password) {
            this.passwordAttempts = 0;
            this.lockoutUntil = null;
            form.reset();
            form.classList.remove('was-validated');
            bootstrap.Modal.getInstance(document.getElementById('passwordModal')).hide();
            if (this.pendingAction) {
                this[this.pendingAction](...this.pendingActionArgs);
                this.pendingAction = null;
                this.pendingActionArgs = null;
            }
        } else {
            this.passwordAttempts++;
            passwordInput.value = '';
            form.classList.add('was-validated');
            if (this.passwordAttempts >= this.maxAttempts) {
                this.lockoutUntil = Date.now() + this.lockoutDuration;
                this.showAlert(`Demasiados intentos fallidos. Bloqueado por 5 minutos.`, 'danger', 'report');
                bootstrap.Modal.getInstance(document.getElementById('passwordModal')).hide();
            } else {
                this.showAlert(`Contraseña incorrecta. Intentos restantes: ${this.maxAttempts - this.passwordAttempts}.`, 'danger', 'report');
            }
        }
    },

    addFloor() {
        const newFloor = this.sanitizeInput(document.getElementById('new-floor').value.trim());
        if (!newFloor) {
            this.showAlert('Por favor, ingrese un nombre de piso válido.', 'danger', 'config');
            return;
        }
        if (this.floors.includes(newFloor)) {
            this.showAlert('El piso ya existe.', 'warning', 'config');
            return;
        }
        this.floors.push(newFloor);
        this.data.config.floors = this.floors;
        this.saveData();
        this.updateFloors();
        document.getElementById('new-floor').value = '';
        this.showAlert('Piso agregado exitosamente.', 'success', 'config');
    },

    removeFloor(floor) {
        if (!confirm(`¿Eliminar Piso ${floor}? Esto borrará todos los datos asociados.`)) return;
        this.floors = this.floors.filter(f => f !== floor);
        delete this.data.luz[floor];
        delete this.data.agua[floor];
        this.data.config.floors = this.floors;
        this.saveData();
        this.updateFloors();
        this.showAlert(`Piso ${floor} eliminado.`, 'success', 'config');
    },

    clearData() {
        if (!confirm('¿Limpiar todos los datos? Esta acción es irreversible.')) return;
        localStorage.removeItem('recibosData');
        this.data = { luz: {}, agua: {}, config: { floors: ['1', '2', '3'] } };
        this.floors = this.data.config.floors;
        this.updateFloors();
        if (this.chart) this.chart.destroy();
        document.getElementById('report-result').innerHTML = '';
        this.showAlert('Datos limpiados exitosamente.', 'success', 'config');
    },

    backupData() {
        const dataStr = JSON.stringify(this.data, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        saveAs(blob, `recibos_backup_${new Date().toISOString().split('T')[0]}.json`);
        this.showAlert('Respaldo descargado exitosamente.', 'success', 'config');
    },

    restoreData() {
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = '.json';
        fileInput.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) {
                this.showAlert('Por favor, seleccione un archivo JSON.', 'warning', 'config');
                return;
            }
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const restoredData = JSON.parse(e.target.result);
                    if (!restoredData.luz || !restoredData.agua || !restoredData.config || !Array.isArray(restoredData.config.floors)) {
                        throw new Error('Formato de datos inválido');
                    }
                    this.data = restoredData;
                    this.floors = this.data.config.floors;
                    this.saveData();
                    this.updateFloors();
                    this.showAlert('Datos restaurados exitosamente.', 'success', 'config');
                } catch (error) {
                    this.showAlert('Error al restaurar datos. Asegúrese de que el archivo sea válido.', 'danger', 'config');
                }
            };
            reader.readAsText(file);
        };
        fileInput.click();
    },

    updateDashboard() {
        let totalLuz = 0, totalAgua = 0;
        this.floors.forEach(floor => {
            if (this.data.luz[floor]) {
                Object.values(this.data.luz[floor]).forEach(year => {
                    Object.values(year).forEach(record => totalLuz += record.total);
                });
            }
            if (this.data.agua[floor]) {
                Object.values(this.data.agua[floor]).forEach(year => {
                    Object.values(year).forEach(record => totalAgua += record.total);
                });
            }
        });
        document.getElementById('total-luz').textContent = totalLuz.toFixed(2);
        document.getElementById('total-agua').textContent = totalAgua.toFixed(2);
        document.getElementById('total-floors').textContent = this.floors.length;
    },

    calculate(service, event) {
        event.preventDefault();
        const form = document.getElementById(`${service}-form`);
        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }

        const inputs = {
            floor: document.getElementById(`${service}-floor`).value,
            year: document.getElementById(`${service}-year`).value,
            month: document.getElementById(`${service}-month`).value,
            prev: document.getElementById(`${service}-prev`).value,
            curr: document.getElementById(`${service}-curr`).value,
            price: document.getElementById(`${service}-price`).value,
            sewerage: service === 'agua' ? document.getElementById('agua-sewerage')?.value : null,
            fixedCargo: document.getElementById(`${service}-fixed-cargo`)?.value,
            fixedAlumbrado: document.getElementById(`${service}-fixed-alumbrado`)?.value,
            fixedAporte: document.getElementById(`${service}-fixed-aporte`)?.value
        };

        if (!this.validateNumberInput(inputs.prev, 'Consumo Anterior', service) ||
            !this.validateNumberInput(inputs.curr, 'Consumo Actual', service) ||
            !this.validateNumberInput(inputs.price, service === 'agua' ? 'Precio por m³ - Agua' : 'Precio por unidad', service) ||
            (service === 'agua' && !this.validateNumberInput(inputs.sewerage, 'Precio por m³ - Alcantarillado', service)) ||
            (service === 'luz' && !this.validateNumberInput(inputs.fixedCargo, 'Cargo Fijo', service)) ||
            (service === 'luz' && !this.validateNumberInput(inputs.fixedAlumbrado, 'Alumbrado Público', service)) ||
            (service === 'luz' && !this.validateNumberInput(inputs.fixedAporte, 'Aporte Ley', service))) {
            return;
        }

        const floor = inputs.floor;
        const year = parseInt(inputs.year);
        const month = inputs.month;
        const prev = parseFloat(inputs.prev);
        const curr = parseFloat(inputs.curr);
        const price = parseFloat(inputs.price);

        let consumption, subTotal, impuesto, total, resultHTML;

        if (service === 'agua') {
            const sewerage = parseFloat(inputs.sewerage);
            consumption = curr - prev;
            const waterCost = consumption * price;
            const sewerageCost = consumption * sewerage;
            subTotal = waterCost + sewerageCost;
            impuesto = subTotal * 0.18;
            total = subTotal + impuesto;

            if (!this.data[service][floor]) this.data[service][floor] = {};
            if (!this.data[service][floor][year]) this.data[service][floor][year] = {};
            this.data[service][floor][year][month] = {
                prev, curr, consumption, price, sewerage, waterCost, sewerageCost, subTotal, impuesto, total
            };

            const monthName = MONTHS[parseInt(month) - 1];
            resultHTML = `
                <h4 class="text-lg font-semibold">Detalle para Piso ${floor} - ${monthName} / ${year}</h4>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <p><strong>Consumo Anterior:</strong> ${prev.toFixed(2)} m³</p>
                    <p><strong>Consumo Actual:</strong> ${curr.toFixed(2)} m³</p>
                    <p><strong>Total de Consumo:</strong> ${consumption.toFixed(2)} m³</p>
                    <p><strong>Costo Agua:</strong> S/ ${waterCost.toFixed(2)}</p>
                    <p><strong>Costo Alcantarillado:</strong> S/ ${sewerageCost.toFixed(2)}</p>
                    <p><strong>Sub Total:</strong> S/ ${subTotal.toFixed(2)}</p>
                    <p><strong>Impuesto 18%:</strong> S/ ${impuesto.toFixed(2)}</p>
                    <p><strong>Importe Total:</strong> S/ ${total.toFixed(2)}</p>
                </div>
            `;
        } else {
            const fixedCargo = parseFloat(inputs.fixedCargo);
            const fixedAlumbrado = parseFloat(inputs.fixedAlumbrado);
            const fixedAporte = parseFloat(inputs.fixedAporte);
            consumption = curr - prev;
            subTotal = consumption * price;
            impuesto = subTotal * 0.18;
            const gastosFijos = fixedCargo + fixedAlumbrado + fixedAporte;
            total = subTotal + impuesto + gastosFijos;

            if (!this.data[service][floor]) this.data[service][floor] = {};
            if (!this.data[service][floor][year]) this.data[service][floor][year] = {};
            this.data[service][floor][year][month] = {
                prev, curr, consumption, price, subTotal, impuesto, gastosFijos, total,
                fixedCargo, fixedAlumbrado, fixedAporte
            };

            const monthName = MONTHS[parseInt(month) - 1];
            resultHTML = `
                <h4 class="text-lg font-semibold">Detalle para Piso ${floor} - ${monthName} / ${year}</h4>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <p><strong>Consumo Anterior:</strong> ${prev.toFixed(2)} kWh</p>
                    <p><strong>Consumo Actual:</strong> ${curr.toFixed(2)} kWh</p>
                    <p><strong>Consumo kWh:</strong> ${consumption.toFixed(2)}</p>
                    <p><strong>Sub Total:</strong> S/ ${subTotal.toFixed(2)}</p>
                    <p><strong>Impuesto 18%:</strong> S/ ${impuesto.toFixed(2)}</p>
                    <p><strong>Gastos Fijos:</strong> S/ ${gastosFijos.toFixed(2)}</p>
                    <p><strong>Detalles Gastos:</strong> Cargo: ${fixedCargo.toFixed(2)}, Alumbrado: ${fixedAlumbrado.toFixed(2)}, Aporte: ${fixedAporte.toFixed(2)}</p>
                    <p><strong>Total:</strong> S/ ${total.toFixed(2)}</p>
                </div>
            `;
        }

        this.saveData();
        document.getElementById(`${service}-result`).innerHTML = resultHTML;
        this.showAlert('Cálculo guardado exitosamente.', 'success', service);
        form.reset();
        document.getElementById(`${service}-year`).value = this.currentYear;
        form.classList.remove('was-validated');
    },

    generateReport(event) {
        event.preventDefault();
        const form = document.getElementById('report-form');
        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }
        const service = document.getElementById('report-service').value;
        const selectedFloor = document.getElementById('report-floor').value;
        const selectedYearInput = document.getElementById('report-year').value;
        const selectedYear = selectedYearInput ? parseInt(selectedYearInput) : '';
        const unit = service === 'luz' ? 'kWh' : 'm³';
        let reportHTML = `<h4 class="text-lg font-semibold">Reporte para ${service.toUpperCase()} ${selectedFloor ? '- Piso ' + selectedFloor : '- Todos los Pisos'} ${selectedYear ? '- Año ' + selectedYear : ''}</h4>`;
        let totalGlobal = 0;
        let chartData = { labels: [], consumption: [], totals: [] };

        const selectedFloors = selectedFloor ? [selectedFloor] : this.floors;
        const table = document.createElement('table');
        table.className = 'table table-striped table-bordered';
        table.innerHTML = `
            <thead>
                <tr>
                    <th>Piso</th>
                    <th>Año</th>
                    <th>Mes</th>
                    <th>Consumo (${unit})</th>
                    <th>Sub Total (S/)</th>
                    <th>Impuesto (S/)</th>
                    <th>${service === 'luz' ? 'Gastos Fijos (S/)' : 'Costo Agua (S/) / Alcantarillado (S/)'}</th>
                    <th>Total (S/)</th>
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody></tbody>
        `;
        const tbody = table.querySelector('tbody');

        selectedFloors.forEach(floor => {
            if (!this.data[service][floor]) return;
            let years = selectedYear ? [selectedYear] : Object.keys(this.data[service][floor]).map(y => parseInt(y)).sort((a, b) => a - b);
            years.forEach(y => {
                const months = Object.keys(this.data[service][floor][y] || {}).map(m => parseInt(m)).sort((a, b) => a - b);
                months.forEach(m => {
                    const d = this.data[service][floor][y][m];
                    const monthName = MONTHS[m - 1];
                    const extraField = service === 'luz' 
                        ? `${d.gastosFijos.toFixed(2)}`
                        : `${d.waterCost.toFixed(2)} / ${d.sewerageCost.toFixed(2)}`;
                    const row = `
                        <tr>
                            <td>${floor}</td>
                            <td>${y}</td>
                            <td>${monthName}</td>
                            <td>${d.consumption.toFixed(2)}</td>
                            <td>${d.subTotal.toFixed(2)}</td>
                            <td>${d.impuesto.toFixed(2)}</td>
                            <td>${extraField}</td>
                            <td>${d.total.toFixed(2)}</td>
                            <td>
                                <button class="btn btn-sm btn-warning mr-1" onclick="RecibosSystem.promptPassword('editReceipt', ['${service}', '${floor}', ${y}, ${m}])">Editar</button>
                                <button class="btn btn-sm btn-danger" onclick="RecibosSystem.promptPassword('deleteReceipt', ['${service}', '${floor}', ${y}, ${m}])">Eliminar</button>
                            </td>
                        </tr>`;
                    tbody.innerHTML += row;
                    totalGlobal += d.total;
                    chartData.labels.push(`${monthName} ${y}`);
                    chartData.consumption.push(d.consumption);
                    chartData.totals.push(d.total);
                });
            });
        });

        if (tbody.innerHTML === '') {
            reportHTML = '<p class="text-muted">No hay datos disponibles para los criterios seleccionados.</p>';
            document.querySelector('.chart-container').style.display = 'none';
        } else {
            reportHTML += table.outerHTML;
            reportHTML += `<p class="font-semibold"><strong>Total General:</strong> S/ ${totalGlobal.toFixed(2)}</p>`;
            document.querySelector('.chart-container').style.display = 'block';
        }
        document.getElementById('report-result').innerHTML = reportHTML;

        if (this.chart) this.chart.destroy();
        if (chartData.labels.length === 0) {
            this.showAlert('No hay datos para mostrar en el gráfico.', 'warning', 'report');
            return;
        }

        const ctx = document.getElementById('consumption-chart').getContext('2d');
        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: chartData.labels,
                datasets: [
                    {
                        label: `Consumo (${unit})`,
                        data: chartData.consumption,
                        borderColor: '#3b82f6',
                        backgroundColor: 'rgba(59, 130, 246, 0.2)',
                        fill: true,
                        yAxisID: 'y'
                    },
                    {
                        label: 'Total (S/)',
                        data: chartData.totals,
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.2)',
                        fill: true,
                        yAxisID: 'y1'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        type: 'linear',
                        position: 'left',
                        title: { display: true, text: `Consumo (${unit})` },
                        beginAtZero: true
                    },
                    y1: {
                        type: 'linear',
                        position: 'right',
                        title: { display: true, text: 'Total (S/)' },
                        beginAtZero: true,
                        grid: { drawOnChartArea: false }
                    },
                    x: {
                        title: { display: true, text: 'Período' }
                    }
                },
                plugins: {
                    legend: { position: 'top' },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                let label = context.dataset.label || '';
                                if (label) label += ': ';
                                label += context.parsed.y.toFixed(2);
                                return label;
                            }
                        }
                    }
                }
            }
        });
        this.showAlert('Reporte generado exitosamente.', 'success', 'report');
        form.classList.remove('was-validated');
    },

    editReceipt(service, floor, year, month) {
        const receipt = this.data[service][floor][year][month];
        document.getElementById('edit-service').value = service;
        document.getElementById('edit-floor').value = floor;
        document.getElementById('edit-year').value = year;
        document.getElementById('edit-month').value = month;
        document.getElementById('edit-prev').value = receipt.prev;
        document.getElementById('edit-curr').value = receipt.curr;
        document.getElementById('edit-price').value = receipt.price;
        const sewerageContainer = document.getElementById('edit-sewerage-container');
        if (service === 'agua') {
            sewerageContainer.style.display = 'block';
            document.getElementById('edit-sewerage').value = receipt.sewerage;
            document.getElementById('edit-sewerage').setAttribute('required', '');
        } else {
            sewerageContainer.style.display = 'none';
            document.getElementById('edit-sewerage').removeAttribute('required');
        }
        const modal = new bootstrap.Modal(document.getElementById('editReceiptModal'));
        modal.show();
    },

    saveEditedReceipt(event) {
        event.preventDefault();
        const form = document.getElementById('edit-receipt-form');
        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }

        const service = document.getElementById('edit-service').value;
        const floor = document.getElementById('edit-floor').value;
        const year = parseInt(document.getElementById('edit-year').value);
        const month = document.getElementById('edit-month').value;
        const prev = parseFloat(document.getElementById('edit-prev').value);
        const curr = parseFloat(document.getElementById('edit-curr').value);
        const price = parseFloat(document.getElementById('edit-price').value);

        if (!this.validateNumberInput(prev, 'Consumo Anterior', service) ||
            !this.validateNumberInput(curr, 'Consumo Actual', service) ||
            !this.validateNumberInput(price, service === 'agua' ? 'Precio por m³ - Agua' : 'Precio por unidad', service)) {
            return;
        }

        if (service === 'agua') {
            const sewerage = parseFloat(document.getElementById('edit-sewerage').value);
            if (!this.validateNumberInput(sewerage, 'Precio por m³ - Alcantarillado', service)) {
                return;
            }
            const consumption = curr - prev;
            const waterCost = consumption * price;
            const sewerageCost = consumption * sewerage;
            const subTotal = waterCost + sewerageCost;
            const impuesto = subTotal * 0.18;
            const total = subTotal + impuesto;

            this.data[service][floor][year][month] = {
                prev, curr, consumption, price, sewerage, waterCost, sewerageCost, subTotal, impuesto, total
            };
        } else {
            const fixedCargo = parseFloat(document.getElementById('edit-fixed-cargo')?.value || 0);
            const fixedAlumbrado = parseFloat(document.getElementById('edit-fixed-alumbrado')?.value || 0);
            const fixedAporte = parseFloat(document.getElementById('edit-fixed-aporte')?.value || 0);
            if (!this.validateNumberInput(fixedCargo, 'Cargo Fijo', service) ||
                !this.validateNumberInput(fixedAlumbrado, 'Alumbrado Público', service) ||
                !this.validateNumberInput(fixedAporte, 'Aporte Ley', service)) {
                return;
            }
            const consumption = curr - prev;
            const subTotal = consumption * price;
            const impuesto = subTotal * 0.18;
            const gastosFijos = fixedCargo + fixedAlumbrado + fixedAporte;
            const total = subTotal + impuesto + gastosFijos;

            this.data[service][floor][year][month] = {
                prev, curr, consumption, price, subTotal, impuesto, gastosFijos, total,
                fixedCargo, fixedAlumbrado, fixedAporte
            };
        }

        this.saveData();
        bootstrap.Modal.getInstance(document.getElementById('editReceiptModal')).hide();
        this.generateReport({ preventDefault: () => {} });
        this.showAlert('Recibo actualizado exitosamente.', 'success', 'report');
        form.classList.remove('was-validated');
    },

    deleteReceipt(service, floor, year, month) {
        if (!confirm(`¿Eliminar recibo de ${service.toUpperCase()} para Piso ${floor}, ${MONTHS[month - 1]} ${year}?`)) return;
        delete this.data[service][floor][year][month];
        this.saveData();
        this.generateReport({ preventDefault: () => {} });
        this.showAlert('Recibo eliminado exitosamente.', 'success', 'report');
    },

    exportToPDF() {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        const service = document.getElementById('report-service').value;
        const selectedFloor = document.getElementById('report-floor').value;
        const selectedYearInput = document.getElementById('report-year').value;
        const selectedYear = selectedYearInput ? parseInt(selectedYearInput) : '';
        const unit = service === 'luz' ? 'kWh' : 'm³';
        
        // Encabezado
        doc.setFontSize(16);
        doc.text(`Reporte para ${service.toUpperCase()} ${selectedFloor ? '- Piso ' + selectedFloor : '- Todos los Pisos'} ${selectedYear ? '- Año ' + selectedYear : ''}`, 10, 10);
        
        // Tabla de datos
        let y = 20;
        const headers = ['Piso', 'Año', 'Mes', `Consumo (${unit})`, 'Sub Total (S/)', 'Impuesto (S/)', service === 'luz' ? 'Gastos Fijos (S/)' : 'Costo Agua / Alcantarillado (S/)', 'Total (S/)'];
        const selectedFloors = selectedFloor ? [selectedFloor] : this.floors;
        let totalGlobal = 0;
        let dataRows = [];

        selectedFloors.forEach(floor => {
            if (!this.data[service][floor]) return;
            let years = selectedYear ? [selectedYear] : Object.keys(this.data[service][floor]).map(y => parseInt(y)).sort((a, b) => a - b);
            years.forEach(y => {
                const months = Object.keys(this.data[service][floor][y] || {}).map(m => parseInt(m)).sort((a, b) => a - b);
                months.forEach(m => {
                    const d = this.data[service][floor][y][m];
                    const monthName = MONTHS[m - 1];
                    const extraField = service === 'luz' 
                        ? `${d.gastosFijos.toFixed(2)}`
                        : `${d.waterCost.toFixed(2)} / ${d.sewerageCost.toFixed(2)}`;
                    dataRows.push([floor, y.toString(), monthName, d.consumption.toFixed(2), d.subTotal.toFixed(2), d.impuesto.toFixed(2), extraField, d.total.toFixed(2)]);
                    totalGlobal += d.total;
                });
            });
        });

        if (dataRows.length === 0) {
            doc.setFontSize(12);
            doc.text('No hay datos disponibles para los criterios seleccionados.', 10, y);
        } else {
            doc.autoTable({
                startY: y,
                head: [headers],
                body: dataRows,
                theme: 'striped',
                headStyles: { fillColor: [59, 130, 246], textColor: [255, 255, 255] },
                styles: { fontSize: 10 },
                margin: { left: 10, right: 10 }
            });
            y = doc.lastAutoTable.finalY + 10;
            doc.setFontSize(12);
            doc.text(`Total General: S/ ${totalGlobal.toFixed(2)}`, 10, y);
        }

        doc.save(`reporte_${new Date().toISOString().split('T')[0]}.pdf`);
        this.showAlert('PDF exportado exitosamente.', 'success', 'report');
    },

    exportToWord() {
        const reportContent = document.getElementById('report-result').innerHTML;
        const blob = new Blob(['\ufeff', `<html><body>${reportContent}</body></html>`], { type: 'application/msword' });
        saveAs(blob, `reporte_${new Date().toISOString().split('T')[0]}.doc`);
        this.showAlert('Documento Word exportado exitosamente.', 'success', 'report');
    },

    exportToExcel() {
        const table = document.querySelector('#report-result table');
        if (!table) {
            this.showAlert('No hay tabla para exportar a Excel.', 'warning', 'report');
            return;
        }
        const wb = XLSX.utils.table_to_book(table, { sheet: 'Reporte' });
        XLSX.writeFile(wb, `reporte_${new Date().toISOString().split('T')[0]}.xlsx`);
        this.showAlert('Excel exportado exitosamente.', 'success', 'report');
    },

    setupEventListeners() {
        document.getElementById('luz-form').addEventListener('submit', (e) => this.calculate('luz', e));
        document.getElementById('agua-form').addEventListener('submit', (e) => this.calculate('agua', e));
        document.getElementById('report-form').addEventListener('submit', (e) => this.generateReport(e));
        document.getElementById('login-form').addEventListener('submit', (e) => this.login(e));
        document.getElementById('forgot-password-form').addEventListener('submit', (e) => this.recoverPassword(e));
        document.getElementById('change-username-form').addEventListener('submit', (e) => this.changeUsername(e));
        document.getElementById('change-password-form').addEventListener('submit', (e) => this.changePassword(e));
        document.getElementById('edit-receipt-form').addEventListener('submit', (e) => this.saveEditedReceipt(e));
        document.getElementById('password-form').addEventListener('submit', (e) => this.verifyPassword(e));
    }
};

window.onload = () => RecibosSystem.init();