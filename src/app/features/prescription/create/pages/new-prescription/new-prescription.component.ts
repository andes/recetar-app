import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { PatientsService } from '@services/patients.service';
import { Patient } from '@interfaces/patients';
import { Prescriptions } from '@interfaces/prescriptions';
import { PrescriptionsService } from '@services/prescriptions.service';
import { CertificatesService } from '@services/certificates.service';
import { PracticesService } from '@services/practices.service';
import { Certificate } from '@interfaces/certificate';
import { Practice } from '@interfaces/practices';
import { VademecumEntry } from '@interfaces/vademecum';
import { SidebarItem } from '@shared/components/layout/sidebar/sidebar.component';
import { SidebarService } from '@shared/services/sidebar.service';
import { NotificationService } from '@shared/services/notification.service';
import { Subject, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, catchError, takeUntil, finalize, map } from 'rxjs/operators';
import { PrescriptionDraftService } from '../../services/prescription-draft.service';
import { FrequencyTrackerService } from '@shared/services/frequency-tracker.service';
import { AuthService } from '@auth/services/auth.service';
import { FrequentPatient, MedicationItem, DocumentDraft, DocumentType, CertificateFormData, PracticeFormData } from '../../models/prescription-draft';
import { toPrescriptionPayload, toCertificatePayload, toPracticePayload } from '../../models/medication-adapter';
import { SecurityPinService } from '@features/profile/services/security-pin.service';
import { PendingPrescriptionService } from '@features/profile/services/pending-prescription.service';
import { SecurityPinDialogComponent } from '@features/profile/components/security-pin-dialog/security-pin-dialog.component';
import { PatientDetailDialogComponent, PatientDetailDialogData, PatientDetailDialogMode, PatientDetailDialogResult } from '@features/patients/components/patient-detail-dialog/patient-detail-dialog.component';
import { PendingPrescription } from '@features/profile/models/security-pin.model';
import { SubOrganization } from '@interfaces/organizations';
import { UserService } from '@services/users.service';
import { getInitials, formatName, formatDni, getAge } from '@utils/patient-format';
import { getUserFacingErrorMessage } from '@shared/utils/error-presentation.util';

interface ProfessionalPayload {
    userId: string;
    businessName: string;
    organizacion?: { _id?: string; nombre: string };
}

@Component({
    selector: 'app-new-prescription',
    templateUrl: './new-prescription.component.html',
    styleUrls: ['./new-prescription.component.sass'],
    standalone: false
})
export class NewPrescriptionComponent implements OnInit, OnDestroy {
    sidebarItems: SidebarItem[] = [];

    getInitials = getInitials;
    formatName = formatName;
    formatDni = formatDni;
    getAge = getAge;

    patientSearchForm: FormGroup;

    frequentPatients: FrequentPatient[] = [];
    favoritePatients: FrequentPatient[] = [];
    patientResults: Patient[] = [];
    showPatientResults = false;
    isSearchingPatient = false;
    patientNotFound = false;

    draft: DocumentDraft = { type: 'prescription', patient: null, medications: [], certificateData: null, practiceData: null };

    creatingPatient = false;
    creatingDocument: DocumentType | null = null;
    editingMedicationIndex: number | null = null;
    editingCertificate = false;
    editingPractice = false;
    isDuplicating = false;
    emptyPatient = new Patient('', '', '');
    sidebarOpen = false;

    hasPinActive = false;
    pendingPrescription: PendingPrescription | null = null;
    isSending = false;
    sendError: string | null = null;

    userOrganizations: SubOrganization[] = [];
    organizationsLoading = false;

    patientObrasSociales: { nombre: string; codigoPuco: number }[] = [];

    get showFrequentPatients(): boolean {
        return !this.showPatientResults && !this.isSearchingPatient && !this.patientNotFound;
    }

    private destroy$ = new Subject<void>();

    constructor(
        private fb: FormBuilder,
        private patientsService: PatientsService,
        private prescriptionsService: PrescriptionsService,
        private certificatesService: CertificatesService,
        private practicesService: PracticesService,
        private sidebarService: SidebarService,
        private draftService: PrescriptionDraftService,
        private frequencyTracker: FrequencyTrackerService,
        private authService: AuthService,
        private notification: NotificationService,
        private securityPinService: SecurityPinService,
        private pendingPrescriptionService: PendingPrescriptionService,
        private dialog: MatDialog,
        private userService: UserService,
    ) { }

    ngOnInit(): void {
        this.sidebarItems = this.sidebarService.getItems();

        this.patientSearchForm = this.fb.group({ patientTerm: [''] });

        this.frequentPatients = this.loadFrequentPatients();
        this.favoritePatients = this.frequentPatients.slice(0, 2);

        this.patientSearchForm.get('patientTerm').valueChanges.pipe(
            debounceTime(300),
            distinctUntilChanged(),
            takeUntil(this.destroy$)
        ).subscribe((term: string) => {
            if (typeof term === 'string' && term.length >= 3) {
                this.isSearchingPatient = true;
                this.showPatientResults = true;
                this.patientNotFound = false;
                this.patientsService.searchPatients(term).pipe(
                    catchError(() => of([]))
                ).subscribe((results) => {
                    const arr = Array.isArray(results) ? results : [];
                    this.isSearchingPatient = false;
                    this.patientResults = arr;
                    this.showPatientResults = arr.length > 0;
                    this.patientNotFound = arr.length === 0;
                });
            } else {
                this.patientResults = [];
                this.showPatientResults = false;
                this.patientNotFound = false;
                this.isSearchingPatient = false;
            }
        });

        this.draftService.draft$.pipe(takeUntil(this.destroy$))
            .subscribe((d) => this.draft = d);

        this.checkPendingPrescription();
        this.loadPinStatus();
        this.loadUserOrganizations();
    }

    private checkPendingPrescription(): void {
        this.pendingPrescription = this.pendingPrescriptionService.getDraft();
    }

    get showPendingBanner(): boolean {
        return this.pendingPrescription !== null;
    }

    get hasDraftErrors(): boolean {
        return this.draft.medications.some((med) => !!med.sendError) || !!this.sendError;
    }

    discardPendingPrescription(): void {
        this.pendingPrescriptionService.clearDraft();
        this.pendingPrescription = null;
    }

    resumePendingPrescription(): void {
        if (!this.pendingPrescription) { return; }
        const payload = this.pendingPrescription.payload as Record<string, any>;

        if (payload.patient) {
            const p = payload.patient;
            const patient = new Patient(
                p.lastName || '',
                p.firstName || '',
                p.sex || '',
                p.status || p.estado || '',
                p.dni || '',
                undefined,
                undefined,
                p.fechaNac || null,
            );
            patient.idMPI = p.idMPI || p._id || '';
            patient.estado = p.estado || p.status || '';
            this.draftService.setPatient(patient);
        }

        if (payload.supplies && Array.isArray(payload.supplies)) {
            const medications: MedicationItem[] = payload.supplies.map((s: any) => {
                const base = {
                    quantity: Number(s.quantity) || 1,
                    packageQuantity: Number(s.quantityPresentation) || 0,
                    diagnostic: s.diagnostic || '',
                    indication: s.indication || '',
                    duplicate: !!s.duplicate,
                    triplicate: !!s.triplicate,
                    serie: s.triplicateData?.serie || '',
                    numero: s.triplicateData?.numero?.toString() || '',
                    obraSocial: s.obraSocial || undefined,
                };

                if (s.supply?.type === 'magistral') {
                    return {
                        ...base,
                        type: 'magistral' as const,
                        magistral: {
                            _id: s.supply.code?.value as string | undefined,
                            nombre: s.supply.name || '',
                        },
                    };
                }

                return {
                    ...base,
                    supply: s.supply ? {
                        id: Number(s.supply.code?.value) || 0,
                        nombre: s.supply.name || '',
                        presentacion: s.supply.firstPresentation || '',
                        precio: s.supply.price ?? 0,
                        potencia: s.supply.power || '',
                        droga_descrip: s.supply.activePrinciple || '',
                        accion_descrip: s.supply.actionDesc || '',
                        codigoDeBarras: s.supply.barCode ? [s.supply.barCode] : [],
                        snomed: '',
                    } as any : undefined,
                } as MedicationItem;
            });
            this.draftService.setMedications(medications);
        }

        if (payload.organizacion) {
            const org = this.userOrganizations.find(o =>
                (o._id && o._id === payload.organizacion._id) || o.nombre === payload.organizacion.nombre
            );
            if (org) {
                this.draftService.setOrganizacion(org);
            }
        }

        if (payload.date) {
            this.draftService.setType('prescription');
        }

        this.pendingPrescriptionService.clearDraft();
        this.pendingPrescription = null;
    }

    private loadPinStatus(): void {
        this.securityPinService.getStatus().pipe(
            takeUntil(this.destroy$),
            catchError(() => of({ isActive: false }))
        ).subscribe((status) => {
            this.hasPinActive = status.isActive;
        });
    }

    private loadUserOrganizations(): void {
        this.organizationsLoading = true;
        const userId = this.authService.getLoggedUserId();
        this.userService.getUserById(userId).pipe(
            takeUntil(this.destroy$),
            catchError(() => of({ organizaciones: [] } as any)),
            finalize(() => this.organizationsLoading = false)
        ).subscribe((user) => {
            this.userOrganizations = user.organizaciones || [];
            this.preselectOrganization(userId);
        });
    }

    private preselectOrganization(userId: string): void {
        const lastOrgId = localStorage.getItem(`recetar_last_org_${userId}`);
        if (lastOrgId) {
            const found = this.userOrganizations.find(o =>
                (o._id && o._id === lastOrgId) || o.nombre === lastOrgId
            );
            if (found) {
                this.draftService.setOrganizacion(found);
                return;
            }
        }
        if (this.userOrganizations.length === 1) {
            this.draftService.setOrganizacion(this.userOrganizations[0]);
        }
    }

    selectOrg(org: SubOrganization): void {
        this.draftService.setOrganizacion(org);
        const userId = this.authService.getLoggedUserId();
        const key = org._id || org.nombre;
        localStorage.setItem(`recetar_last_org_${userId}`, key);
    }

    orgDisplayFn = (org: SubOrganization): string => org.nombre;

    orgSubtitleFn = (org: SubOrganization): string => org.direccion || '';

    orgTrackByFn = (_index: number, org: SubOrganization): string => org._id || org.nombre;

    orgBadgeFn = (org: SubOrganization): { label: string; variant: string } =>
        org?.ambito === 'publico'
            ? { label: 'Público', variant: 'success' }
            : { label: 'Privado', variant: 'info' };

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private readonly MAX_MEDICATIONS = 3;

    addMedicationToDraft(item: MedicationItem): void {
        if (this.draft.medications.length >= this.MAX_MEDICATIONS) {
            this.notification.warning(`Máximo ${this.MAX_MEDICATIONS} medicamentos por receta.`);
            return;
        }
        const withOrg = this.attachMagistralOrg(item);
        this.draftService.addMedication(withOrg);
        this.backToDocuments();
    }

    private attachMagistralOrg(item: MedicationItem): MedicationItem {
        if (item.type !== 'magistral' || item.magistralOrg) {
            return item;
        }
        const org = this.draft.organizacion;
        if (!org) {
            return item;
        }
        return {
            ...item,
            magistralOrg: {
                _id: org._id,
                nombre: org.nombre,
                ambito: org.ambito,
            },
        };
    }

    magistralOrgChanged(item: MedicationItem): boolean {
        if (item.type !== 'magistral' || !item.magistralOrg) {
            return false;
        }
        const current = this.draft.organizacion;
        if (!current) {
            return true;
        }
        if (item.magistralOrg._id && current._id && item.magistralOrg._id !== current._id) {
            return true;
        }
        return item.magistralOrg.nombre !== current.nombre;
    }

    get editingMedication(): MedicationItem | null {
        if (this.editingMedicationIndex != null && this.draft.medications[this.editingMedicationIndex]) {
            return this.draft.medications[this.editingMedicationIndex];
        }
        return null;
    }

    editMedication(index: number): void {
        this.creatingDocument = 'prescription';
        this.editingMedicationIndex = index;
        this.draftService.setType('prescription');
    }

    onMedicationUpdated(event: { item: MedicationItem; index: number }): void {
        const existing = this.draft.medications[event.index];
        let item = event.item;
        if (item.type === 'magistral' && !item.magistralOrg) {
            item = existing?.magistralOrg
                ? { ...item, magistralOrg: existing.magistralOrg }
                : this.attachMagistralOrg(item);
        }
        this.draftService.replaceMedication(event.index, item);
        this.advanceDuplicateOrBack();
    }

    cancelEditMedication(): void {
        if (this.isDuplicating && this.editingMedicationIndex != null) {
            this.draftService.removeMedication(this.editingMedicationIndex);
            if (this.draft.medications.length === 0) {
                this.backToDocuments();
                return;
            }
            if (this.editingMedicationIndex >= this.draft.medications.length) {
                this.editingMedicationIndex = this.draft.medications.length - 1;
            }
            return;
        }
        this.backToDocuments();
    }

    private advanceDuplicateOrBack(): void {
        if (this.isDuplicating && this.editingMedicationIndex != null) {
            const nextIndex = this.editingMedicationIndex + 1;
            if (nextIndex < this.draft.medications.length) {
                this.editingMedicationIndex = nextIndex;
            } else {
                this.isDuplicating = false;
                this.backToDocuments();
            }
        } else {
            this.backToDocuments();
        }
    }

    editCertificate(): void {
        this.creatingDocument = 'certificate';
        this.editingCertificate = true;
        this.draftService.setType('certificate');
    }

    onCertificateSaved(data: CertificateFormData): void {
        this.draftService.setCertificateData(data);
        this.backToDocuments();
    }

    cancelCertificateEdit(): void {
        this.backToDocuments();
    }

    removeCertificate(): void {
        this.draftService.setCertificateData(null);
    }

    editPractice(): void {
        this.creatingDocument = 'practice';
        this.editingPractice = true;
        this.draftService.setType('practice');
    }

    onPracticeSaved(data: PracticeFormData): void {
        this.draftService.setPracticeData(data);
        this.backToDocuments();
    }

    cancelPracticeEdit(): void {
        this.backToDocuments();
    }

    removePractice(): void {
        this.draftService.setPracticeData(null);
    }

    get canFinalize(): boolean {
        if (!this.draft.patient) { return false; }
        if (this.draft.type === 'prescription' && !this.draft.organizacion) { return false; }
        if (this.draft.type === 'prescription' && this.requiresPublicOrganization && this.draft.organizacion?.ambito === 'privado') {
            return false;
        }
        switch (this.draft.type) {
            case 'prescription': return this.draft.medications.length > 0;
            case 'certificate': return !!this.draft.certificateData;
            case 'practice': return !!this.draft.practiceData;
            default: return false;
        }
    }

    get hasMagistralInDraft(): boolean {
        return this.draft.medications.some((item) => item.type === 'magistral');
    }

    get patientWithoutDni(): boolean {
        return !!this.draft.patient && !this.draft.patient.dni;
    }

    get requiresPublicOrganization(): boolean {
        return this.hasMagistralInDraft || this.patientWithoutDni;
    }

    get publicOrganizationRequiredMessage(): string {
        if (!this.requiresPublicOrganization) {
            return '';
        }
        if (this.patientWithoutDni && this.hasMagistralInDraft) {
            return 'Este paciente sin DNI y los medicamentos magistrales solo pueden prescribirse en organizaciones públicas.';
        }
        if (this.patientWithoutDni) {
            return 'Este paciente no tiene DNI: solo puede prescribirse en organizaciones públicas.';
        }
        return 'Los medicamentos magistrales solo pueden prescribirse en organizaciones públicas.';
    }

    get documentTypeLabel(): string {
        switch (this.draft.type) {
            case 'prescription': return 'receta';
            case 'certificate': return 'certificado';
            case 'practice': return 'práctica';
            default: return 'documento';
        }
    }

    selectPatient(patient: Patient | FrequentPatient): void {
         if ('_id' in patient) {
            const p = patient as Patient;
            this.draftService.setPatient(p);
            this.recordPatientFrequency(p);
            this.loadPatientObrasSociales(p.dni || '', p.sex || '');
        } else {
            const fp = patient as FrequentPatient;
            const patientRequest = fp.dni
                ? this.patientsService.getPatientByDni(fp.dni).pipe(map((patients) => patients[0] || null))
                : this.patientsService.getPatientById(fp.id).pipe(catchError(() => of(null)));
            patientRequest.subscribe({
                next: (p) => {
                    if (p) {
                        p.nombreAutopercibido = p.nombreAutopercibido || fp.nombreAutopercibido;
                        this.draftService.setPatient(p);
                        this.recordPatientFrequency(p);
                        this.loadPatientObrasSociales(p.dni || '', p.sex || '');
                    } else {
                        const p = new Patient(fp.lastName, '', fp.sex, '', fp.dni);
                        p.firstName = fp.firstName;
                        p.nombreAutopercibido = fp.nombreAutopercibido;
                        p.idMPI = fp.id;
                        if (fp.fechaNac) { p.fechaNac = new Date(fp.fechaNac); }
                        p.obraSocial = { nombre: fp.insurance };
                        this.draftService.setPatient(p);
                        this.loadPatientObrasSociales(fp.dni, fp.sex);
                    }
                }
            });
        }
        this.frequentPatients = this.loadFrequentPatients();
    }

    private loadPatientObrasSociales(dni: string, sexo: string): void {
        if (!dni || !sexo) {
            this.patientObrasSociales = [];
            return;
        }
        this.patientsService.getPatientOSByDni(dni, sexo).pipe(
            takeUntil(this.destroy$),
        ).subscribe((res: unknown) => {
            const data = Array.isArray(res) ? res : (res ? [res] : []);
            this.patientObrasSociales = (data as { nombre?: string; codigoPuco?: number }[])
                .filter(os => os?.nombre)
                .map(os => ({
                    nombre: os.nombre!,
                    codigoPuco: os.codigoPuco ?? 0,
                }));
        });
    }

    get patientDisplayName(): string {
        return formatName(this.draft.patient, true);
    }

    get patientRealName(): string {
        return formatName(this.draft.patient);
    }

    get patientRealNameTooltip(): string {
        return this.draft.patient?.nombreAutopercibido
            ? `Nombre real: ${this.patientRealName}`
            : '';
    }

    editPatient(): void {
        this.openPatientDialog('edit');
    }

    viewPatient(): void {
        this.openPatientDialog('detail');
    }

    private openPatientDialog(initialMode: PatientDetailDialogMode): void {
        const patient = this.draft.patient;
        if (!patient) { return; }

        const dialogRef = this.dialog.open<PatientDetailDialogComponent, PatientDetailDialogData, PatientDetailDialogResult>(
            PatientDetailDialogComponent,
            {
                data: { patient, initialMode },
                width: '680px',
                maxWidth: '95vw',
                panelClass: 'dialog-flush',
                disableClose: true,
                ariaLabel: initialMode === 'edit' ? 'Editar paciente' : 'Datos del paciente',
            },
        );

        dialogRef.afterClosed().pipe(takeUntil(this.destroy$)).subscribe((updatedPatient) => {
            if (updatedPatient) {
                this.onPatientSaved(updatedPatient);
            }
        });
    }

    removePatient(): void {
        this.draftService.clearPatient();
    }

    showForm(type: DocumentType): void {
        this.creatingDocument = type;
        this.editingMedicationIndex = null;
        this.editingCertificate = false;
        this.editingPractice = false;
        this.draftService.setType(type);
    }

    backToDocuments(): void {
        this.creatingDocument = null;
        this.editingMedicationIndex = null;
        this.editingCertificate = false;
        this.editingPractice = false;
        this.isDuplicating = false;
    }

    duplicateDocument(event: { type: DocumentType; document: Prescriptions | Certificate | Practice }): void {
        const patient = this.draft.patient;
        if (!patient) { return; }

        this.editingMedicationIndex = null;
        this.editingCertificate = false;
        this.editingPractice = false;
        this.isDuplicating = false;
        this.creatingDocument = event.type;
        this.draftService.setType(event.type);

        switch (event.type) {
            case 'prescription': {
                const prescription = event.document as Prescriptions;
                this.draftService.setPatient(patient);
                const items = prescription.supplies.map(s => this.supplyToMedicationItem(s, prescription.tratamientoProlongado));
                const currentCount = this.draft.medications.length;
                const available = this.MAX_MEDICATIONS - currentCount;
                if (available <= 0) {
                    this.notification.warning(`Máximo ${this.MAX_MEDICATIONS} medicamentos por receta.`);
                    break;
                }
                const toAdd = items.slice(0, available);
                this.draftService.setMedications([...this.draft.medications, ...toAdd]);
                if (toAdd.length > 0) {
                    this.isDuplicating = true;
                    this.creatingDocument = 'prescription';
                    this.editingMedicationIndex = currentCount;
                }
                break;
            }
            case 'certificate': {
                const certificate = event.document as Certificate;
                this.draftService.setPatient(patient);
                this.draftService.setCertificateData({
                    certificate: certificate.certificate,
                    startDate: certificate.startDate,
                    cantDias: certificate.cantDias,
                });
                this.editingCertificate = true;
                break;
            }
            case 'practice': {
                const practice = event.document as Practice;
                this.draftService.setPatient(patient);
                this.draftService.setPracticeData({
                    practice: practice.practice,
                    diagnostic: practice.diagnostic,
                    indications: practice.indications,
                });
                this.editingPractice = true;
                break;
            }
        }
    }

    private supplyToMedicationItem(s: Prescriptions['supplies'][0], tratamientoProlongado?: number): MedicationItem {
        const sup = s.supply as unknown as Record<string, unknown> | undefined;

        if (sup?.type === 'magistral') {
            const code = sup?.code as Record<string, unknown> | undefined;
            return {
                type: 'magistral',
                magistral: {
                    _id: (code?.value as string) || undefined,
                    nombre: (sup?.name as string) || (sup?.nombre as string) || '',
                },
                quantity: s.quantity || 1,
                packageQuantity: s.quantityPresentation ? Number(s.quantityPresentation) : 1,
                diagnostic: s.diagnostic || '',
                indication: s.indication || '',
                duplicate: s.duplicate || false,
                triplicate: s.triplicate || false,
                tratamientoProlongado,
                serie: s.triplicateData?.serie || '',
                numero: s.triplicateData?.numero?.toString() || '',
                obraSocial: s.obraSocial as MedicationItem['obraSocial'],
            };
        }

        const supply: VademecumEntry = sup?.name || sup?.nombre
            ? {
                id: Number((sup?.code as Record<string, unknown>)?.value) || (sup?.id as number) || 0,
                nombre: (sup?.name || sup?.nombre || '') as string,
                presentacion: (sup?.firstPresentation || sup?.presentacion || '') as string,
                precio: (sup?.precio as number) || 0,
                droga_descrip: (sup?.activePrinciple || sup?.droga_descrip || '') as string,
                accion_descrip: (sup?.accion_descrip as string) || '',
                snomed: (sup?.snomed as string) || '',
                estado: '', importado: '', heladera: '', troquel: '', codigoDeBarras: [],
                atcs: [], iva: '', laboratorio: 0, tipoDeVenta: 0, controlSaludPublica: 0,
                tamanio: 0, forma: 0, via: 0, droga: 0, accion: 0, vigencia: '',
                unidadPotencia: 0, potencia: '', unidadUnidades: 0, unidades: 0,
                gtins: [], gravamen: '', celiacos: '', ndrogas: [],
                cobs: {}, prospecto: 0, fecha_act: '',
            }
            : undefined as unknown as VademecumEntry;

        return {
            supply,
            quantity: s.quantity || 1,
            packageQuantity: s.quantityPresentation ? Number(s.quantityPresentation) : 1,
            diagnostic: s.diagnostic || '',
            indication: s.indication || '',
            duplicate: s.duplicate || false,
            triplicate: s.triplicate || false,
            tratamientoProlongado,
            serie: s.triplicateData?.serie || '',
            numero: s.triplicateData?.numero?.toString() || '',
            obraSocial: s.obraSocial as MedicationItem['obraSocial'],
        };
    }

    private recordPatientFrequency(p: Patient): void {
        this.frequencyTracker.recordUsage('patients', p.dni || p._id || '', {
            firstName: p.firstName,
            lastName: p.lastName,
            initials: this.getInitials(p),
            dni: p.dni,
            insurance: p.obraSocial?.nombre || '',
            sex: p.sex || '',
            fechaNac: p.fechaNac ? p.fechaNac.toISOString() : '',
            nombreAutopercibido: p.nombreAutopercibido || '',
            genero: p.genero || '',
            status: p.status || p.estado || '',
        });
    }

    onPatientSaved(updatedPatient: Patient): void {
        this.draftService.setPatient(updatedPatient);
    }

    getSearchDni(): string | null {
        const term = (this.patientSearchForm?.get('patientTerm')?.value || '').replace(/\D/g, '');
        return term.length >= 6 && term.length <= 8 ? term : null;
    }

    onPatientCreated(patient: Patient): void {
        this.draftService.setPatient(patient);
        this.recordPatientFrequency(patient);
        this.creatingPatient = false;
    }

    removeMedication(index: number): void {
        this.draftService.removeMedication(index);
    }

    onFinalizeFromTabs(): void {
        this.finalizePrescription();
    }

    getTotalQuantity(): number {
        return this.draft.medications.reduce((sum, m) => sum + m.quantity, 0);
    }

    getTotalPrice(): number {
        return this.draft.medications.reduce((sum, m) => sum + (m.supply?.precio || 0) * m.quantity, 0);
    }

    getSidebarCertEndDate(): Date {
        const d = this.draft.certificateData;
        if (!d?.startDate || !d?.cantDias) { return d?.startDate || new Date(); }
        const end = new Date(d.startDate);
        end.setDate(end.getDate() + d.cantDias - 1);
        return end;
    }

    finalizePrescription(): void {
        if (!this.draft.patient) { return; }
        if (this.draft.type === 'prescription' && this.requiresPublicOrganization && this.draft.organizacion?.ambito === 'privado') {
            this.notification.warning(this.publicOrganizationRequiredMessage);
            return;
        }

        const professional: ProfessionalPayload = {
            userId: this.authService.getLoggedUserId(),
            businessName: this.authService.getLoggedBusinessName(),
            ...(this.draft.organizacion ? {
                organizacion: {
                    _id: this.draft.organizacion._id,
                    nombre: this.draft.organizacion.nombre,
                }
            } : {}),
        };

        if (this.draft.type === 'prescription') {
            if (this.draft.medications.length === 0) { return; }
            this.startPrescriptionSend(professional);
            return;
        }

        let payload: Record<string, unknown>;
        let serviceCall: (payload: unknown) => any;
        let successMsg: string;

        if (this.draft.type === 'certificate') {
            if (!this.draft.certificateData) { return; }
            payload = toCertificatePayload(this.draft, professional);
            serviceCall = (p) => this.certificatesService.newCertificate(p as any);
            successMsg = 'Certificado creado exitosamente';
        } else if (this.draft.type === 'practice') {
            if (!this.draft.practiceData) { return; }
            payload = toPracticePayload(this.draft, professional);
            serviceCall = (p) => this.practicesService.newPractice(p as any);
            successMsg = 'Práctica creada exitosamente';
        } else {
            return;
        }

        this.pendingPrescriptionService.saveDraft(payload);
        this.sendDocument(payload, serviceCall, successMsg);
    }

    private startPrescriptionSend(professional: ProfessionalPayload): void {
        this.sendError = null;
        if (this.hasPinActive) {
            this.openPinDialogAndSendMedications(professional);
        } else {
            this.sendMedications(professional);
        }
    }

    private openPinDialogAndSendMedications(professional: ProfessionalPayload, errorMessage?: string): void {
        const dialogRef = this.dialog.open(SecurityPinDialogComponent, {
            width: '400px',
            disableClose: true,
            data: { title: 'Confirmar receta' }
        });

        if (errorMessage) {
            dialogRef.componentInstance.setError(errorMessage);
        }

        dialogRef.afterClosed().subscribe((pin: string | null) => {
            if (pin) {
                this.sendMedications(professional, pin);
            }
        });
    }

    // Envía cada medicamento como una receta independiente: los que se publican
    // se quitan del borrador y los que fallan quedan con su error inline.
    private sendMedications(professional: ProfessionalPayload, pin?: string): void {
        const items = [...this.draft.medications];
        if (!items.length) { return; }

        items.forEach((item) => { item.sendError = undefined; });
        this.draftService.setMedications(items);
        this.isSending = true;
        let successCount = 0;

        const sendNext = (index: number): void => {
            if (index >= items.length) {
                this.finishMedicationSend(successCount, professional);
                return;
            }

            const item = items[index];
            const payload = toPrescriptionPayload({ ...this.draft, medications: [item] }, new Date(), professional);

            this.prescriptionsService.newPrescription(payload as any, pin).pipe(
                takeUntil(this.destroy$)
            ).subscribe({
                next: () => {
                    successCount++;
                    this.removeDraftMedication(item);
                    sendNext(index + 1);
                },
                error: (error: any) => {
                    if (error.status === 401 && this.hasPinActive) {
                        this.isSending = false;
                        this.openPinDialogAndSendMedications(professional, 'PIN incorrecto. Intentá de nuevo.');
                        return;
                    }
                    this.setMedicationError(item, getUserFacingErrorMessage(error, 'No se pudo emitir la receta'));
                    sendNext(index + 1);
                }
            });
        };

        sendNext(0);
    }

    private removeDraftMedication(item: MedicationItem): void {
        const index = this.draft.medications.indexOf(item);
        if (index >= 0) {
            this.draftService.removeMedication(index);
        }
    }

    private setMedicationError(item: MedicationItem, message: string): void {
        const index = this.draft.medications.indexOf(item);
        if (index >= 0) {
            this.draftService.updateMedication(index, { sendError: message });
        }
    }

    private finishMedicationSend(successCount: number, professional: ProfessionalPayload): void {
        this.isSending = false;
        const failed = this.draft.medications.filter((item) => !!item.sendError);

        if (successCount > 0) {
            this.notification.success(successCount === 1
                ? 'Receta creada exitosamente'
                : `${successCount} recetas creadas exitosamente`);
        }

        if (failed.length) {
            this.pendingPrescriptionService.saveDraft(
                toPrescriptionPayload({ ...this.draft, medications: failed }, new Date(), professional)
            );
        } else {
            this.pendingPrescriptionService.clearDraft();
            this.draftService.reset();
            this.sendError = null;
        }
    }

    private sendDocument(payload: Record<string, unknown>, serviceCall: (payload: unknown) => any, successMsg: string): void {
        this.isSending = true;
        this.sendError = null;

        serviceCall(payload).pipe(
            takeUntil(this.destroy$),
            finalize(() => this.isSending = false)
        ).subscribe({
            next: () => {
                this.pendingPrescriptionService.clearDraft();
                this.draftService.reset();
                this.sendError = null;
                this.notification.success(successMsg);
            },
            error: (error: any) => {
                this.sendError = getUserFacingErrorMessage(error, 'No se pudo emitir el documento');
            }
        });
    }

    private loadFrequentPatients(): FrequentPatient[] {
        return this.frequencyTracker.getTopFrequent('patients').map(r => ({
            id: r.key,
            firstName: r.data['firstName'] as string || '',
            lastName: r.data['lastName'] as string || '',
            initials: r.data['initials'] as string || '',
            insurance: r.data['insurance'] as string || '',
            dni: r.data['dni'] as string || '',
            sex: r.data['sex'] as string || '',
            fechaNac: r.data['fechaNac'] as string || '',
            nombreAutopercibido: r.data['nombreAutopercibido'] as string || '',
            genero: r.data['genero'] as string || '',
            status: r.data['status'] as string || '',
        }));
    }

    getInsuranceName(patient: Patient): string {
        return patient.obraSocial?.nombre || '';
    }

    hasDifferentObraSocial(item: MedicationItem): boolean {
        if (!item.obraSocial?.nombre) { return false; }
        const patientOS = this.draft.patient?.obraSocial?.nombre;
        return item.obraSocial.nombre !== patientOS;
    }

    getItemObraSocialLabel(item: MedicationItem): string {
        return item.obraSocial?.nombre || this.draft.patient?.obraSocial?.nombre || '';
    }

    get validationStatus(): string {
        const p = this.draft.patient;
        if (!p) { return ''; }
        const estado = p.status || p.estado || '';
        return estado.toLowerCase() === 'validado' ? 'validado' : estado.toLowerCase() === 'temporal' ? 'temporal' : '';
    }

    trackByFrequent(index: number, item: FrequentPatient): string {
        return item.id;
    }

    trackByPatient(index: number, item: Patient): string | undefined {
        return item._id || item.dni || String(index);
    }
}
