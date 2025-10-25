import React, { useState, useMemo, useEffect } from 'react';
import { Client, ViewType, ColumnConfig } from '../../types';
import { styles } from '../../styles/componentStyles';
import { useAuth } from '../../context/AuthContext';
import { AddClientForm } from '../../components/Forms/AddClientForm';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { ActionButtons } from '../../components/ActionButtons';
import { PageControls } from '../../components/PageControls';
import { AiCopilotIcon, EditIcon, DeleteIcon } from '../../assets/icons';

interface ClientsPageProps {
    clients: Client[];
    onSave: (client: Client | Omit<Client, 'id'>) => void;
    onDelete: (clientId: string) => void;
    onToggleCopilot: () => void;
}

interface PageSettings {
    viewType: ViewType;
    sortOption: string;
    filterOption: string;
    columns: ColumnConfig[];
}

const initialColumns: ColumnConfig[] = [
    { id: 'name', label: 'Client Name', isVisible: true, width: 250 },
    { id: 'contactPerson', label: 'Contact Person', isVisible: true, width: 200 },
    { id: 'email', label: 'Email', isVisible: true, width: 250 },
    { id: 'phone', label: 'Phone', isVisible: false, width: 150 },
    { id: 'address', label: 'Address', isVisible: false, width: 300 },
    { id: 'status', label: 'Status', isVisible: true, width: 120 },
    { id: 'actions', label: 'Actions', isVisible: true, width: 100 },
];

export const ClientsPage = React.memo(({ clients, onSave, onDelete, onToggleCopilot }: ClientsPageProps) => {
    const { user } = useAuth();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingClient, setEditingClient] = useState<Client | undefined>(undefined);
    const [deletingClientId, setDeletingClientId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const storageKey = `zenith_erp_clients_page_settings_${user!.id}`;

    const [settings, setSettings] = useState<PageSettings>(() => {
        try {
            const stored = localStorage.getItem(storageKey);
            if (stored) {
                const parsed = JSON.parse(stored) as PageSettings;
                // Ensure columns config is synced with initial config
                const syncedColumns = initialColumns.map(initCol => {
                    const savedCol = parsed.columns.find(p => p.id === initCol.id);
                    return savedCol ? { ...initCol, isVisible: savedCol.isVisible, width: savedCol.width } : initCol;
                }).filter(c => c.id !== 'actions' || user?.role === 'Admin');
                return { ...parsed, columns: syncedColumns };
            }
        } catch (error) {
            console.error("Failed to load clients page settings from localStorage", error);
        }
        return {
            viewType: 'grid',
            sortOption: 'Name (A-Z)',
            filterOption: 'All',
            columns: initialColumns.filter(c => c.id !== 'actions' || user?.role === 'Admin'),
        };
    });

    useEffect(() => {
        try {
            localStorage.setItem(storageKey, JSON.stringify(settings));
        } catch (error) {
            console.error("Failed to save clients page settings to localStorage", error);
        }
    }, [settings, storageKey]);


    const handleExport = (format: string) => {
        console.log(`Exporting clients as ${format}`);
    };

    const handleAddNew = () => {
        setEditingClient(undefined);
        setIsFormOpen(true);
    };

    const handleEdit = (client: Client) => {
        setEditingClient(client);
        setIsFormOpen(true);
    };

    const handleDeleteRequest = (id: string) => setDeletingClientId(id);
    const handleConfirmDelete = () => {
        if (deletingClientId) {
            onDelete(deletingClientId);
            setDeletingClientId(null);
        }
    };
    
    const handleCloseForm = () => {
        setIsFormOpen(false);
        setEditingClient(undefined);
    };

    const displayedClients = useMemo(() => {
        let filtered = [...clients];
        if (settings.filterOption !== 'All') filtered = filtered.filter(c => c.status === settings.filterOption);
        if (searchTerm) {
            const lowercasedTerm = searchTerm.toLowerCase();
            filtered = filtered.filter(client => Object.values(client).some(value => String(value).toLowerCase().includes(lowercasedTerm)));
        }
        
        switch (settings.sortOption) {
            case 'Name (A-Z)': filtered.sort((a, b) => a.name.localeCompare(b.name)); break;
            case 'Name (Z-A)': filtered.sort((a, b) => b.name.localeCompare(a.name)); break;
            case 'Contact Person (A-Z)': filtered.sort((a, b) => a.contactPerson.localeCompare(b.contactPerson)); break;
            case 'Contact Person (Z-A)': filtered.sort((a, b) => b.contactPerson.localeCompare(a.contactPerson)); break;
            case 'Status (A-Z)': filtered.sort((a, b) => a.status.localeCompare(b.status)); break;
            case 'Status (Z-A)': filtered.sort((a, b) => b.status.localeCompare(a.status)); break;
        }

        return filtered;
    }, [clients, searchTerm, settings.sortOption, settings.filterOption]);
    
    const renderTableCell = (client: Client, columnId: string) => {
        if (columnId === 'actions') {
            if (user?.role !== 'Admin') return null;
            return (
                <div style={{display: 'flex', gap: '0.5rem'}}>
                    <button style={styles.tableActionButton} onClick={() => handleEdit(client)} title="Edit Client">
                        <EditIcon size={12} />
                    </button>
                    <button style={styles.tableActionButton} onClick={() => handleDeleteRequest(client.id)} title="Delete Client">
                        <DeleteIcon size={12} />
                    </button>
                </div>
            );
        }
        return client[columnId as keyof Client] as React.ReactNode;
    };

    const renderView = () => {
        if (displayedClients.length === 0) return <p>No clients found matching your criteria.</p>;
        
        const visibleCols = settings.columns.filter(c => c.isVisible);

        switch (settings.viewType) {
            case 'grid':
                return (
                    <div style={styles.clientsGrid}>
                        {displayedClients.map(client => (
                            <div key={client.id} style={styles.clientCard} onDoubleClick={() => user?.role === 'Admin' && handleEdit(client)}>
                                <ActionButtons onEdit={() => handleEdit(client)} onDelete={() => handleDeleteRequest(client.id)} />
                                <h2 style={styles.clientCardHeader}>{client.name}</h2>
                                {visibleCols.filter(c => c.id !== 'name' && c.id !== 'actions').map(col => (
                                    <div key={col.id} style={styles.clientInfoRow}>
                                        <span style={styles.clientInfoLabel}>{col.label}</span>
                                        <span style={styles.clientInfoValue}>{client[col.id as keyof Client] as string}</span>
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                );
            case 'kanban':
                 const groupedByStatus = displayedClients.reduce((acc, client) => {
                    (acc[client.status] = acc[client.status] || []).push(client);
                    return acc;
                }, {} as Record<string, Client[]>);
                return (
                    <div style={styles.kanbanBoard}>
                        {(['Active', 'Prospect', 'Inactive'] as const).map(status => (
                            <div key={status} style={styles.kanbanColumn}>
                                <div style={styles.kanbanColumnHeader}><h3 style={styles.kanbanColumnTitle}>{status} ({(groupedByStatus[status] || []).length})</h3></div>
                                <div style={styles.kanbanColumnContent}>
                                    {(groupedByStatus[status] || []).map(client => (
                                        <div key={client.id} style={styles.kanbanCard} onDoubleClick={() => user?.role === 'Admin' && handleEdit(client)}>
                                            <ActionButtons onEdit={() => handleEdit(client)} onDelete={() => handleDeleteRequest(client.id)} />
                                            <div style={styles.kanbanCardTitle}>{client.name}</div>
                                        </div>
                                    ))}
                                </div>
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
                            {displayedClients.map(client => (
                                <tr key={client.id} style={styles.tableRow}>
                                    {visibleCols.map(col => <td key={col.id} style={styles.tableCell}>{renderTableCell(client, col.id)}</td>)}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                );
        }
    };

    const clientToDelete = clients.find(c => c.id === deletingClientId);

    return (
        <div style={styles.pageContainer}>
            <header style={styles.pageHeader}>
                <div>
                    <h1 style={styles.pageTitle}>Clients</h1>
                    <p style={styles.pageSubtitle}>Manage and view all client information.</p>
                </div>
                <div style={styles.pageHeaderActions}>
                    <button style={styles.copilotHeaderButton} onClick={() => onToggleCopilot()}>
                        <AiCopilotIcon />
                        <span>AI Copilot</span>
                    </button>
                    {user?.role === 'Admin' && (
                        <button onClick={handleAddNew} style={{...styles.settingsPageButton, ...styles.settingsButtonPrimary}}>
                            + Add New Client
                        </button>
                    )}
                </div>
            </header>

            <PageControls
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                sortOptions={['Name (A-Z)', 'Name (Z-A)', 'Contact Person (A-Z)', 'Contact Person (Z-A)', 'Status (A-Z)', 'Status (Z-A)']}
                onSortChange={option => setSettings(s => ({ ...s, sortOption: option }))}
                filterOptions={['All', 'Active', 'Prospect', 'Inactive']}
                onFilterChange={option => setSettings(s => ({ ...s, filterOption: option }))}
                onExport={handleExport}
                viewType={settings.viewType}
                setViewType={type => setSettings(s => ({ ...s, viewType: type }))}
                columnsConfig={settings.columns}
                onColumnsConfigChange={newConfig => setSettings(s => ({ ...s, columns: newConfig }))}
                currentPage={'clients'}
            />
            
            <div style={styles.pageContent}>
                {renderView()}
            </div>

            {isFormOpen && <AddClientForm onClose={handleCloseForm} onSave={onSave} initialData={editingClient} />}
            <ConfirmationModal isOpen={!!deletingClientId} title="Delete Client" message={`Are you sure you want to delete "${clientToDelete?.name}"?`} onConfirm={handleConfirmDelete} onCancel={() => setDeletingClientId(null)} />
        </div>
    );
});
