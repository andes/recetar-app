import { User } from '@interfaces/users';
import { RolesService } from '@services/roles.service';
import { AuditUserItemComponent } from './audit-user-item.component';

describe('AuditUserItemComponent', () => {
    let component: AuditUserItemComponent;

    const rolesService = {
        getRoleDisplayName: (role: string) => role === 'pharmacist' ? 'Farmacéutico' : role,
    } as unknown as RolesService;

    beforeEach(() => {
        component = new AuditUserItemComponent(rolesService);
    });

    it('arma rol y estado del usuario', () => {
        component.user = Object.assign(new User(), {
            businessName: 'Farmacia Del Pueblo',
            cuil: '30712345678',
            email: 'contacto@farmacia.com',
            username: 'farmacia.delpueblo',
            isActive: true,
            lastLogin: new Date(2026, 11, 2),
            roles: [
                { _id: '1', role: 'pharmacist' },
                { _id: '2', role: 'admin' },
            ],
        });

        expect(component.roleName).toBe('Farmacéutico');
        expect(component.extraRolesCount).toBe(1);
        expect(component.roleIcon).toBe('local_pharmacy');
        expect(component.statusLabel).toBe('Activo');
        expect(component.statusVariant).toBe('success');
        expect(component.cuilLabel).toBe('30-71234567-8');
    });

    it('maneja usuario inactivo', () => {
        component.user = Object.assign(new User(), {
            businessName: 'Auditoría Central',
            cuil: '',
            email: '',
            username: '',
            isActive: false,
            roles: [{ _id: '1', role: 'auditor' }],
        });

        expect(component.statusLabel).toBe('Inactivo');
        expect(component.statusVariant).toBe('error');
        expect(component.roleIcon).toBe('fact_check');
        expect(component.cuilLabel).toBe('');
    });
});
