import React, { useState, useMemo, useEffect } from 'react';
import { Voucher, ViewType, ColumnConfig, Project } from '../../types';
import { styles } from '../../styles/componentStyles';
import { useAuth } from '../../context/AuthContext';
import { AddVoucherForm } from '../../components/Forms/AddVoucherForm';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { ActionButtons } from '../../components/ActionButtons';
import { PageControls } from '../../components/PageControls';
import { AiCopilotIcon, EditIcon, DeleteIcon } from '../../assets/icons';

interface VouchersPageProps {
    vouchers: Voucher[];
    projects: Project[];
    onSave: (voucher: Voucher | Omit<Voucher, 'id'>) => void;
    onDelete: (voucherId: string) => void;
    onToggleCopilot: () => void;
}

interface PageSettings {
    viewType: ViewType;
    sortOption: string;
    filterOption: string;
    columns: ColumnConfig[];
}

const initialColumns: ColumnConfig[] = [
    { id: 'voucherNumber', label: 'Voucher #', isVisible: true },
    { id: 'date', label: 'Date', isVisible: true },
    { id: 'payeeName', label: 'Payee', isVisible: true },
    { id: 'amount', label: 'Amount', isVisible: true },
    { id: 'project', label: 'Project', isVisible: true },
    { id: 'status', label: 'Status', isVisible: true },
    { id: 'description', label: 'Description', isVisible: false },
    { id: 'actions', label: 'Actions', isVisible: true },
];

const getStatusStyle = (status: Voucher['status']) => {
    switch (status) {
        case 'Pending': return { color: '#856404', backgroundColor: '#fff3cd' };
        case 'Approved': return { color: '#004085', backgroundColor: '#cce5ff' };
        case 'Paid': return { color: '#155724', backgroundColor: '#d4edda' };
        case 'Cancelled': return { color: '#721c24', backgroundColor: '#f8d7da' };
        default: return {};
    }
};


export const VouchersPage = React.memo(({ vouchers, projects, onSave, onDelete, onToggleCopilot }: VouchersPageProps) => {
    const { user } = useAuth();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingVoucher, setEditingVoucher] = useState<Voucher | undefined>(undefined);
    const [deletingVoucherId, setDeletingVoucherId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const projectMap = useMemo(() => new Map(projects.map(p => [p.id, p.name])), [projects]);

    const storageKey = `zenith_erp_vouchers_page_settings_${user!.id}`;

    const [settings, setSettings] = useState<PageSettings>(() => {
        try {
            const stored = localStorage.getItem(storageKey);
            if (stored) {
                const parsed = JSON.parse(stored) as PageSettings;
                const syncedColumns = initialColumns.map(initCol => {
                    const savedCol = parsed.columns.find(p => p.id === initCol.id);
                    return savedCol ? { ...initCol, isVisible: savedCol.isVisible, width: savedCol.width } : initCol;
                }).filter(c => c.id !== 'actions' || user?.role === 'Admin');
                return { ...parsed, columns: syncedColumns };
            }
        } catch (error) { console.error("Failed to load vouchers page settings", error); }
        return {
            viewType: 'list',
            sortOption: 'Date (Newest)',
            filterOption: 'All',
            columns: initialColumns.filter(c => c.id !== 'actions' || user?.role === 'Admin'),
        };
    });

    useEffect(() => {
        try { localStorage.setItem(storageKey, JSON.stringify(settings)); } 
        catch (error) { console.error("Failed to save vouchers page settings", error); }
    }, [settings, storageKey]);

    const handleAddNew = () => { setEditingVoucher(undefined); setIsFormOpen(true); };
    const handleEdit = (voucher: Voucher) => { setEditingVoucher(voucher); setIsFormOpen(true); };
    const handleDeleteRequest = (id: string) => setDeletingVoucherId(id);
    const handleConfirmDelete = () => { if (deletingVoucherId) { onDelete(deletingVoucherId); setDeletingVoucherId(null); }};
    const handleCloseForm = () => { setIsFormOpen(false); setEditingVoucher(undefined); };

    const displayedVouchers = useMemo(() => {
        let filtered = [...vouchers];
        if (settings.filterOption !== 'All') filtered = filtered.filter(v => v.status === settings.filterOption);
        if (searchTerm) {
            const lowercasedTerm = searchTerm.toLowerCase();
            filtered = filtered.filter(v => Object.values(v).some(value => String(value).toLowerCase().includes(lowercasedTerm)) || (projectMap.get(v.projectId) || '').toLowerCase().includes(lowercasedTerm));
        }
        
        switch (settings.sortOption) {
            case 'Date (Newest)': filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()); break;
            case 'Date (Oldest)': filtered.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()); break;
            case 'Amount (High-Low)': filtered.sort((a, b) => b.amount - a.amount); break;
            case 'Amount (Low-High)': filtered.sort((a, b) => a.amount - b.amount); break;
        }

        return filtered;
    }, [vouchers, searchTerm, settings.sortOption, settings.filterOption, projectMap]);
    
    const renderTableCell = (voucher: Voucher, columnId: string) => {
        switch (columnId) {
            case 'actions':
                return user?.role === 'Admin' ? (
                    <div style={{display: 'flex', gap: '0.5rem'}}>
                        <button style={styles.tableActionButton} onClick={() => handleEdit(voucher)} title="Edit Voucher"><EditIcon size={12} /></button>
                        <button style={styles.tableActionButton} onClick={() => handleDeleteRequest(voucher.id)} title="Delete Voucher"><DeleteIcon size={12} /></button>
                    </div>
                ) : null;
            case 'amount':
                return `$${voucher.amount.toLocaleString()}`;
            case 'project':
                return projectMap.get(voucher.projectId) || 'N/A';
            case 'status':
                return <span style={{...styles.statusTag, ...getStatusStyle(voucher.status)}}>{voucher.status}</span>;
            default:
                return voucher[columnId as keyof Voucher] as React.ReactNode;
        }
    };

    const renderView = () => {
        if (displayedVouchers.length === 0) return <p>No vouchers found matching your criteria.</p>;
        
        const visibleCols = settings.columns.filter(c => c.isVisible);

        switch (settings.viewType) {
            case 'grid':
                return (
                    <div style={styles.clientsGrid}>
                        {displayedVouchers.map(voucher => (
                            <div key={voucher.id} style={styles.clientCard} onDoubleClick={() => user?.role === 'Admin' && handleEdit(voucher)}>
                                <ActionButtons onEdit={() => handleEdit(voucher)} onDelete={() => handleDeleteRequest(voucher.id)} />
                                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'}}>
                                    <h2 style={styles.clientCardHeader}>{voucher.voucherNumber}</h2>
                                    <span style={{...styles.statusTag, ...getStatusStyle(voucher.status)}}>{voucher.status}</span>
                                </div>
                                <div style={styles.clientInfoRow}><span style={styles.clientInfoLabel}>Payee</span><span style={styles.clientInfoValue}>{voucher.payeeName}</span></div>
                                <div style={styles.clientInfoRow}><span style={styles.clientInfoLabel}>Amount</span><span style={{...styles.clientInfoValue, fontWeight: 'bold'}}>${voucher.amount.toLocaleString()}</span></div>
                                <div style={styles.clientInfoRow}><span style={styles.clientInfoLabel}>Date</span><span style={styles.clientInfoValue}>{voucher.date}</span></div>
                            </div>
                        ))}
                    </div>
                );
            case 'list':
            default:
                return (
                    <table style={styles.table}>
                        <thead>
                            <tr style={styles.tableHeaderRow}>
                                {visibleCols.map(col => <th key={col.id} style={styles.tableHeader}>{col.label}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {displayedVouchers.map(voucher => (
                                <tr key={voucher.id} style={styles.tableRow}>
                                    {visibleCols.map(col => <td key={col.id} style={styles.tableCell}>{renderTableCell(voucher, col.id)}</td>)}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                );
        }
    };

    const voucherToDelete = vouchers.find(v => v.id === deletingVoucherId);

    return (
        <div style={styles.pageContainer}>
            <header style={styles.pageHeader}>
                <div>
                    <h1 style={styles.pageTitle}>Vouchers</h1>
                    <p style={styles.pageSubtitle}>Manage all payment vouchers and financial records.</p>
                </div>
                <div style={styles.pageHeaderActions}>
                    <button style={styles.copilotHeaderButton} onClick={() => onToggleCopilot()}>
                        <AiCopilotIcon />
                        <span>AI Copilot</span>
                    </button>
                    {user?.role === 'Admin' && (
                        <button onClick={handleAddNew} style={{...styles.settingsPageButton, ...styles.settingsButtonPrimary}}>
                            + Add New Voucher
                        </button>
                    )}
                </div>
            </header>

            <PageControls
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                sortOptions={['Date (Newest)', 'Date (Oldest)', 'Amount (High-Low)', 'Amount (Low-High)']}
                onSortChange={option => setSettings(s => ({ ...s, sortOption: option }))}
                filterOptions={['All', 'Pending', 'Approved', 'Paid', 'Cancelled']}
                onFilterChange={option => setSettings(s => ({ ...s, filterOption: option }))}
                onExport={(format) => console.log(format)}
                viewType={settings.viewType}
                setViewType={type => setSettings(s => ({ ...s, viewType: type }))}
                columnsConfig={settings.columns}
                onColumnsConfigChange={newConfig => setSettings(s => ({ ...s, columns: newConfig }))}
                currentPage={'vouchers'}
            />
            
            <div style={styles.pageContent}>
                {renderView()}
            </div>

            {isFormOpen && <AddVoucherForm onClose={handleCloseForm} onSave={onSave} initialData={editingVoucher} projects={projects}/>}
            <ConfirmationModal isOpen={!!deletingVoucherId} title="Delete Voucher" message={`Are you sure you want to delete voucher "${voucherToDelete?.voucherNumber}"?`} onConfirm={handleConfirmDelete} onCancel={() => setDeletingVoucherId(null)} />
        </div>
    );
});