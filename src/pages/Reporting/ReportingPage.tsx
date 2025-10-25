import React, { useState, useMemo } from 'react';
import { UnifiedActivityLog, Project, Client, Payslip } from '../../types';
import { styles as globalStyles } from '../../styles/componentStyles';
import { SearchIcon } from '../../assets/icons';

interface ReportingPageProps {
    unifiedLogs: UnifiedActivityLog[];
    projects: Project[];
    clients: Client[];
    payslips: Payslip[];
}

type ReportingTab = 'Financial Overview' | 'Audit Trail';

const pageStyles: { [key: string]: React.CSSProperties } = {
    dashboardGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '1.5rem',
        marginBottom: '1.5rem',
    },
    chartCard: {
        backgroundColor: 'var(--white)',
        borderRadius: '12px',
        border: '1px solid var(--light-grey)',
        padding: '1.5rem',
        boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
    },
    chartTitle: {
        margin: '0 0 1rem 0',
        fontSize: '1.1rem',
        fontWeight: 600,
    },
    logTableContainer: {
        backgroundColor: 'var(--white)',
        borderRadius: '12px',
        border: '1px solid var(--light-grey)',
        overflow: 'hidden',
    },
    kpiCard: {
        backgroundColor: 'var(--white)',
        borderRadius: '12px',
        border: '1px solid var(--light-grey)',
        padding: '1.5rem',
        boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
    },
    kpiTitle: {
        margin: '0 0 0.5rem 0',
        fontSize: '0.9rem',
        fontWeight: 500,
        color: '#6c757d',
    },
    kpiValue: {
        margin: 0,
        fontSize: '2rem',
        fontWeight: 'bold',
    },
};

const formatCurrency = (value: number) => {
    if (Math.abs(value) >= 1_000_000) {
        return `$${(value / 1_000_000).toFixed(2)}M`;
    }
    if (Math.abs(value) >= 1_000) {
        return `$${(value / 1_000).toFixed(1)}K`;
    }
    return `$${value.toFixed(0)}`;
};

const KpiCard = ({ title, value, color = 'var(--text-color)' }: { title: string, value: string, color?: string }) => (
    <div style={pageStyles.kpiCard}>
        <h3 style={pageStyles.kpiTitle}>{title}</h3>
        <p style={{ ...pageStyles.kpiValue, color }}>{value}</p>
    </div>
);

const HorizontalBarChart = ({ data, title, valueFormatter, colorMap }: { 
    data: { label: string; value: number, secondaryValue?: number }[], 
    title: string, 
    valueFormatter: (value: number) => string,
    colorMap?: { primary: string, secondary: string }
}) => {
    const maxValue = useMemo(() => Math.max(...data.map(d => Math.max(d.value, d.secondaryValue || 0)), 1), [data]);
    const { primary: primaryColor = 'var(--primary-color)', secondary: secondaryColor = '#6c757d' } = colorMap || {};

    return (
        <div style={pageStyles.chartCard}>
            <h3 style={pageStyles.chartTitle}>{title}</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {data.map(({ label, value, secondaryValue }) => (
                    <div key={label} style={{ display: 'grid', gridTemplateColumns: '120px 1fr 80px', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontSize: '0.8rem', color: '#495057', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={label}>{label}</span>
                        <div style={{ backgroundColor: '#e9ecef', borderRadius: '4px', position: 'relative', height: '24px' }}>
                            {secondaryValue !== undefined && (
                                <div title={`Expense: ${valueFormatter(secondaryValue)}`} style={{ position: 'absolute', width: `${(secondaryValue / maxValue) * 100}%`, backgroundColor: secondaryColor, height: '100%', borderRadius: '4px', opacity: 0.7 }} />
                            )}
                            <div title={`Budget/Revenue: ${valueFormatter(value)}`} style={{ position: 'absolute', width: `${(value / maxValue) * 100}%`, backgroundColor: primaryColor, height: '100%', borderRadius: '4px' }} />
                        </div>
                        <span style={{ fontSize: '0.8rem', fontWeight: 500, textAlign: 'right' }}>{valueFormatter(value)}</span>
                    </div>
                ))}
                {data.length === 0 && <p style={{color: '#6c757d', fontSize: '0.9rem'}}>No data available.</p>}
            </div>
        </div>
    );
};

export const ReportingPage = ({ unifiedLogs, projects, clients, payslips }: ReportingPageProps) => {
    const [activeTab, setActiveTab] = useState<ReportingTab>('Financial Overview');
    const [searchTerm, setSearchTerm] = useState('');

    const financialData = useMemo(() => {
        const totalRevenue = projects.reduce((sum, p) => sum + p.budget, 0);
        const totalPayrollExpense = payslips.reduce((sum, p) => sum + p.grossPay, 0);

        const projectCosts = payslips.reduce((acc, p) => {
            if (p.projectId) {
                acc[p.projectId] = (acc[p.projectId] || 0) + p.grossPay;
            }
            return acc;
        }, {} as Record<string, number>);

        const projectProfitability = projects.map(p => ({
            label: p.name,
            value: p.budget,
            secondaryValue: projectCosts[p.id] || 0
        })).sort((a,b) => (b.value - (b.secondaryValue || 0)) - (a.value - (a.secondaryValue || 0)));

        const clientRevenue = clients.map(client => {
            const revenue = projects
                .filter(p => p.clientId === client.id)
                .reduce((sum, p) => sum + p.budget, 0);
            return { label: client.name, value: revenue };
        }).filter(c => c.value > 0).sort((a,b) => b.value - a.value);
        
        const profitableProjects = projectProfitability.filter(p => p.value > (p.secondaryValue || 0)).length;

        return {
            totalRevenue,
            totalPayrollExpense,
            netPotential: totalRevenue - totalPayrollExpense,
            profitableProjects,
            projectProfitability,
            clientRevenue
        };
    }, [projects, clients, payslips]);

    const displayedLogs = useMemo(() => {
        if (!searchTerm) return unifiedLogs;
        const lowerSearch = searchTerm.toLowerCase();
        return unifiedLogs.filter(log =>
            log.recordName.toLowerCase().includes(lowerSearch) ||
            log.change.toLowerCase().includes(lowerSearch) ||
            log.actor.toLowerCase().includes(lowerSearch)
        );
    }, [unifiedLogs, searchTerm]);

    const renderFinancialOverview = () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={pageStyles.dashboardGrid}>
                <KpiCard title="Total Potential Revenue" value={formatCurrency(financialData.totalRevenue)} color="#28a745" />
                <KpiCard title="Total Payroll Expenses" value={formatCurrency(financialData.totalPayrollExpense)} color="#dc3545" />
                <KpiCard title="Net Potential" value={formatCurrency(financialData.netPotential)} color={financialData.netPotential >= 0 ? 'var(--primary-color)' : '#dc3545'} />
                <KpiCard title="Profitable Projects" value={`${financialData.profitableProjects} / ${projects.length}`} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
                <HorizontalBarChart 
                    data={financialData.projectProfitability} 
                    title="Project Profitability (Budget vs. Expense)" 
                    valueFormatter={formatCurrency}
                    colorMap={{primary: '#28a745', secondary: '#dc3545'}}
                />
                <HorizontalBarChart 
                    data={financialData.clientRevenue} 
                    title="Revenue by Client" 
                    valueFormatter={formatCurrency}
                />
            </div>
        </div>
    );
    
    const renderAuditTrail = () => (
        <div style={pageStyles.logTableContainer}>
            <div style={{ ...globalStyles.searchInputContainer, maxWidth: '100%', borderRadius: 0, border: 'none', borderBottom: '1px solid var(--light-grey)', padding: '0.75rem 1rem' }}>
                <SearchIcon />
                <input type="text" style={globalStyles.searchInput} placeholder="Search records, changes, or actors..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            <div style={{ overflow: 'auto', maxHeight: '65vh' }}>
                <table style={globalStyles.table}>
                    <thead>
                        <tr style={globalStyles.tableHeaderRow}>
                            <th style={globalStyles.tableHeader}>Timestamp</th>
                            <th style={globalStyles.tableHeader}>Actor</th>
                            <th style={globalStyles.tableHeader}>Module</th>
                            <th style={globalStyles.tableHeader}>Record</th>
                            <th style={globalStyles.tableHeader}>Change Description</th>
                        </tr>
                    </thead>
                    <tbody>
                        {displayedLogs.map((log, index) => (
                            <tr key={`${log.timestamp}-${index}`} style={globalStyles.tableRow}>
                                <td style={{...globalStyles.tableCell, whiteSpace: 'nowrap'}}>{new Date(log.timestamp).toLocaleString()}</td>
                                <td style={globalStyles.tableCell}>{log.actor}</td>
                                <td style={globalStyles.tableCell}>{log.module}</td>
                                <td style={globalStyles.tableCell}>{log.recordName}</td>
                                <td style={globalStyles.tableCell}>{log.change}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                 {displayedLogs.length === 0 && <p style={{textAlign: 'center', padding: '2rem', color: '#6c757d'}}>No logs found for your search.</p>}
            </div>
        </div>
    );
    
    return (
        <div style={globalStyles.pageContainer}>
            <header style={globalStyles.pageHeader}>
                <div>
                    <h1 style={globalStyles.pageTitle}>Reporting & Audits</h1>
                    <p style={globalStyles.pageSubtitle}>Analyze financial performance and system-wide activity.</p>
                </div>
            </header>
             <div style={{ ...globalStyles.settingsTabs, padding: '0 1.5rem' }}>
                <button 
                    style={{...globalStyles.settingsTab, ...(activeTab === 'Financial Overview' ? globalStyles.settingsTabActive : {})}} 
                    onClick={() => setActiveTab('Financial Overview')}
                >
                    Financial Overview
                </button>
                <button 
                    style={{...globalStyles.settingsTab, ...(activeTab === 'Audit Trail' ? globalStyles.settingsTabActive : {})}} 
                    onClick={() => setActiveTab('Audit Trail')}
                >
                    Audit Trail
                </button>
            </div>
            <div style={{...globalStyles.pageContent, paddingTop: '1.5rem'}}>
                {activeTab === 'Financial Overview' && renderFinancialOverview()}
                {activeTab === 'Audit Trail' && renderAuditTrail()}
            </div>
        </div>
    );
};