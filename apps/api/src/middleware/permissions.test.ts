import { describe,expect,it,vi } from 'vitest';
import type { Request,Response } from 'express';
import { requirePermission } from './permissions';
import { readPermissions } from '../modules/permissions/permissions.repository';
vi.mock('../modules/permissions/permissions.repository',()=>({readPermissions:vi.fn()}));

const req={auth:{userId:'test',role:'commercial'}} as Request;
describe('proteção da API por módulo',()=>{
  it('nega uma sessão ausente',async()=>{
    const next=vi.fn();await requirePermission('clients','view')({} as Request,{} as Response,next);
    expect(next.mock.calls[0][0]).toMatchObject({status:401});
  });
  it('nega uma operação não autorizada',async()=>{
    vi.mocked(readPermissions).mockResolvedValue([]);
    const next=vi.fn();await requirePermission('clients','approve')(req,{} as Response,next);
    expect(next.mock.calls[0][0]).toMatchObject({status:403});
  });
  it('autoriza a operação atribuída',async()=>{
    vi.mocked(readPermissions).mockResolvedValue([{module:'clients',view:true,create:true,edit:false,approve:false}]);
    const next=vi.fn();await requirePermission('clients','create')(req,{} as Response,next);
    expect(next).toHaveBeenCalledWith();
  });
});
