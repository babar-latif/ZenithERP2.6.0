import React, { useState, useEffect } from 'react';
import { LibraryData, ViewType, LibraryTab } from '../../types';
import { styles } from '../../styles/componentStyles';
import { subFilterConfig } from '../../data/config';

export const LibrarySidebar = ({ libraryData, viewType }: { libraryData: LibraryData, viewType: ViewType }) => {
    const [activeTab, setActiveTab] = useState<LibraryTab>('Staff');
    const [activeSubFilter, setActiveSubFilter] = useState('All');

    useEffect(() => {
        setActiveSubFilter('All');
    }, [activeTab]);

    const getFilteredData = () => {
        let data = libraryData[activeTab] as any[];

        if (activeSubFilter !== 'All') {
            switch (activeTab) {
                case 'Staff':
                    data = data.filter(item => (item.skills || []).includes(activeSubFilter));
                    break;
                case 'Assets':
                    data = data.filter(item => item.type === activeSubFilter);
                    break;
                case 'Materials':
                    data = data.filter(item => item.section === activeSubFilter);
                    break;
            }
        }
        return data;
    };

    const renderView = () => {
        const data = getFilteredData();

        switch (viewType) {
            case 'grid':
                return (
                    <div style={styles.libraryGrid}>
                        {data.map((item: any) => (
                            <div key={item.id} style={styles.libraryGridItem}>
                                <div style={styles.gridItemTitle}>{item.name}</div>
                                <div style={styles.gridItemSubtitle}>
                                    {item.role || item.type || `${item.stock} ${item.unit}`}
                                </div>
                            </div>
                        ))}
                    </div>
                );
            
            case 'kanban':
                const groupingKey = { Staff: 'role', Assets: 'type', Materials: 'section' }[activeTab];
                const groupedData = data.reduce((acc, item) => {
                    const key = item[groupingKey] || 'Uncategorized';
                    if (!acc[key]) {
                        acc[key] = [];
                    }
                    acc[key].push(item);
                    return acc;
                }, {} as Record<string, any[]>);

                return (
                    <div style={styles.kanbanBoard}>
                        {Object.entries(groupedData).map(([groupTitle, items]: [string, any[]]) => (
                            <div key={groupTitle} style={styles.kanbanColumn}>
                                <div style={styles.kanbanColumnHeader}>
                                    <h3 style={styles.kanbanColumnTitle}>{groupTitle} ({items.length})</h3>
                                </div>
                                <div style={styles.kanbanColumnContent}>
                                    {items.map(item => (
                                        <div key={item.id} style={styles.kanbanCard}>
                                            <div style={styles.kanbanCardTitle}>{item.name}</div>
                                            <div style={styles.kanbanCardSubtitle}>
                                                {activeTab === 'Materials' ? `${item.stock} ${item.unit}` : (item.skills?.join(', ') || item.type)}
                                            </div>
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
                    <ul style={styles.libraryList}>
                        {data.map((item: any) => (
                            <li key={item.id} style={styles.libraryListItem}>
                                <div>
                                    <div style={styles.listItemTitle}>{item.name}</div>
                                    <div style={styles.listItemSubtitle}>
                                        {item.role || item.type || `${item.stock} ${item.unit} (${item.section})`}
                                    </div>
                                </div>
                                <div style={styles.listItemStatus}>
                                    <span style={styles.statusIndicator}></span>
                                    <span>Available</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                );
        }
    };
    
    return (
        <aside style={styles.librarySidebar}>
            <div style={styles.libraryTabs}>
                {(Object.keys(libraryData) as LibraryTab[]).map(tabName => (
                    <div
                        key={tabName}
                        style={{ ...styles.libraryTab, ...(activeTab === tabName ? styles.libraryTabActive : {}) }}
                        onClick={() => setActiveTab(tabName)}
                        role="tab"
                        aria-selected={activeTab === tabName}
                    >
                        {tabName}
                    </div>
                ))}
            </div>
            <div style={styles.libraryHeaderControls}>
                <div style={styles.libraryControls}>
                    <div style={styles.librarySubTabs}>
                        {subFilterConfig[activeTab].map(filter => (
                            <div
                                key={filter}
                                style={{ ...styles.librarySubTab, ...(activeSubFilter === filter ? styles.librarySubTabActive : {}) }}
                                onClick={() => setActiveSubFilter(filter)}
                            >
                                {filter}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            <div style={styles.libraryContent}>
                {renderView()}
            </div>
        </aside>
    );
};