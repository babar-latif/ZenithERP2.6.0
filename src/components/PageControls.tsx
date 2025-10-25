import React, { useState, useEffect, useRef, useCallback } from 'react';
import { styles } from '../styles/componentStyles';
import { SearchIcon, SortIcon, FilterIcon, ExportIcon, ListIcon, GridIcon, KanbanIcon, ColumnsIcon, GanttIcon } from '../assets/icons';
import { ViewType, Page, ColumnConfig, KanbanView } from '../types';

interface PageControlsProps {
    searchTerm: string;
    onSearchChange: (term: string) => void;
    sortOptions: string[];
    onSortChange: (option: string) => void;
    filterOptions: string[];
    onFilterChange: (option: string) => void;
    multiFilterOptions?: { [group: string]: string[] };
    multiFilterState?: { [group: string]: string[] };
    onMultiFilterChange?: (newState: { [group: string]: string[] }) => void;
    onExport: (format: 'pdf' | 'csv' | 'jpeg' | 'excel' | 'docs') => void;
    viewType: ViewType;
    setViewType: (type: ViewType) => void;
    columnsConfig: ColumnConfig[];
    onColumnsConfigChange: (newConfig: ColumnConfig[]) => void;
    currentPage?: Page;
    showSearch?: boolean;
    showViewSwitcher?: boolean;
    showColumns?: boolean;
    showFilter?: boolean;
    customActions?: React.ReactNode;
    // New props for custom Kanban views
    kanbanViews?: KanbanView[];
    activeKanbanViewId?: string;
    onKanbanViewChange?: (id: string) => void;
    onAddNewKanbanView?: () => void;
    // Props for active filter state
    isFilterActive?: boolean;
    onClearAllFilters?: () => void;
}

export const PageControls = ({
    searchTerm,
    onSearchChange,
    sortOptions,
    onSortChange,
    filterOptions,
    onFilterChange,
    multiFilterOptions,
    multiFilterState,
    onMultiFilterChange,
    onExport,
    viewType,
    setViewType,
    columnsConfig,
    onColumnsConfigChange,
    currentPage,
    showSearch = true,
    showViewSwitcher = true,
    showColumns = true,
    showFilter = true,
    customActions,
    kanbanViews,
    activeKanbanViewId,
    onKanbanViewChange,
    onAddNewKanbanView,
    isFilterActive,
    onClearAllFilters,
}: PageControlsProps) => {
    const [openDropdown, setOpenDropdown] = useState<'sort' | 'filter' | 'export' | 'columns' | 'kanban' | null>(null);
    const controlsRef = useRef<HTMLDivElement>(null);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const cancelCloseTimeout = () => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
    };

    const startCloseTimeout = useCallback(() => {
        cancelCloseTimeout();
        timeoutRef.current = setTimeout(() => {
            setOpenDropdown(null);
        }, 2500); // 2.5 seconds as requested
    }, []);

    useEffect(() => {
        if (openDropdown) {
            startCloseTimeout();
        } else {
            cancelCloseTimeout();
        }
        return () => {
            cancelCloseTimeout();
        };
    }, [openDropdown, startCloseTimeout]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (controlsRef.current && !controlsRef.current.contains(event.target as Node)) {
                setOpenDropdown(null);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const handleDropdownToggle = (dropdown: 'sort' | 'filter' | 'export' | 'columns' | 'kanban') => {
        setOpenDropdown(prev => (prev === dropdown ? null : dropdown));
    };

    const handleColumnToggle = (id: string) => {
        onColumnsConfigChange(columnsConfig.map(col => col.id === id ? { ...col, isVisible: !col.isVisible } : col));
    };
    
    const getGroupedSortOptions = (options: string[]): Record<string, string[]> => {
        const groups: Record<string, string[]> = { 'General': [] };
        options.forEach(option => {
            const lowerOption = option.toLowerCase();
            if (lowerOption.includes('date')) groups['By Date'] = [...(groups['By Date'] || []), option];
            else if (lowerOption.includes('name') || lowerOption.includes('client')) groups['By Name'] = [...(groups['By Name'] || []), option];
            else if (lowerOption.includes('budget') || lowerOption.includes('pay')) groups['By Financial'] = [...(groups['By Financial'] || []), option];
            else if (lowerOption.includes('priority')) groups['By Priority'] = [...(groups['By Priority'] || []), option];
            else groups['General'].push(option);
        });
        if (groups['General'].length === 0) delete groups['General'];
        return groups;
    };

    const getGroupedColumns = (columns: ColumnConfig[]): Record<string, ColumnConfig[]> => {
        const groups: Record<string, ColumnConfig[]> = { 'General': [] };
        columns.forEach(col => {
            const lowerId = col.id.toLowerCase();
            if (lowerId.includes('date')) groups['Scheduling'] = [...(groups['Scheduling'] || []), col];
            else if (['wps', 'boq', 'project', 'client', 'section'].includes(lowerId)) groups['Identification'] = [...(groups['Identification'] || []), col];
            else if (['assignees', 'team', 'contactperson'].includes(lowerId)) groups['People'] = [...(groups['People'] || []), col];
            else if (lowerId.includes('budget')) groups['Financial'] = [...(groups['Financial'] || []), col];
            else groups['General'].push(col);
        });
        if (groups['General'].length === 0) delete groups['General'];
        if (groups['General']) {
            const generalGroup = groups['General'];
            delete groups['General'];
            groups['General'] = generalGroup;
        }
        return groups;
    };
    
    const renderSimpleDropdown = (options: string[], onSelect: (option: string) => void) => (
        <div style={styles.dropdownMenu} onMouseEnter={cancelCloseTimeout} onMouseLeave={startCloseTimeout}>
            {options.map(option => (
                <button key={option} style={styles.dropdownMenuItem} onClick={() => { onSelect(option); setOpenDropdown(null); }}>{option}</button>
            ))}
        </div>
    );
    
    const renderMultiFilterDropdown = () => {
        const handleClearFilters = () => {
            onMultiFilterChange?.({});
        };

        return (
            <div style={styles.dropdownMenuMultiFilter} onMouseEnter={cancelCloseTimeout} onMouseLeave={startCloseTimeout}>
                <div style={styles.dropdownMenuMultiColumn}>
                    {Object.entries(multiFilterOptions!).map(([group, options]) => (
                        <div key={group} style={styles.dropdownMenuGroup}>
                            <h4 style={{ ...styles.multiFilterGroupTitle, marginBottom: '0.75rem' }}>{group}</h4>
                            {options.map(option => (
                                <label key={option} style={{ ...styles.multiFilterItem, padding: '0.5rem 0' }}>
                                    <input
                                        type="checkbox"
                                        checked={multiFilterState?.[group]?.includes(option) || false}
                                        onChange={(e) => {
                                            const currentGroupState = multiFilterState?.[group] || [];
                                            const newGroupState = [...currentGroupState];

                                            if (e.target.checked) {
                                                newGroupState.push(option);
                                            } else {
                                                const index = newGroupState.indexOf(option);
                                                if (index > -1) {
                                                    newGroupState.splice(index, 1);
                                                }
                                            }
                                            onMultiFilterChange?.({ ...multiFilterState, [group]: newGroupState } as any);
                                        }}
                                    />
                                    <span>{option}</span>
                                </label>
                            ))}
                        </div>
                    ))}
                </div>
                <div style={styles.multiFilterFooter}>
                    <button style={styles.clearFilterButton} onClick={handleClearFilters}>
                        Reset
                    </button>
                </div>
            </div>
        );
    };

    const renderKanbanDropdown = () => (
        <div style={styles.dropdownMenu} onMouseEnter={cancelCloseTimeout} onMouseLeave={startCloseTimeout}>
            {(kanbanViews || []).map(view => (
                <button
                    key={view.id}
                    style={styles.dropdownMenuItem}
                    onClick={() => { onKanbanViewChange?.(view.id); setOpenDropdown(null); }}
                >
                    {view.name}
                    {activeKanbanViewId === view.id && <span style={{color: 'var(--primary-color)', marginLeft: '1rem'}}>✓</span>}
                </button>
            ))}
            <div style={styles.settingsMenuSeparator}></div>
            <button
                style={styles.dropdownMenuItem}
                onClick={() => { onAddNewKanbanView?.(); setOpenDropdown(null); }}
            >
                + Create New View
            </button>
        </div>
    );

    const showGantt = currentPage === 'projects' || currentPage === 'tasks';
    const showColumnsButton = showColumns && (viewType === 'list' || viewType === 'grid' || viewType === 'kanban' || viewType === 'gantt');
    
    const renderViewSwitcher = () => {
        const availableViews: {type: ViewType, icon: React.ReactNode, title: string}[] = [
            { type: 'list', icon: <ListIcon />, title: 'List View' },
            { type: 'grid', icon: <GridIcon />, title: 'Grid View' }
        ];

        if (currentPage === 'clients' || currentPage === 'hr' || currentPage === 'tasks') {
            availableViews.push({ type: 'kanban', icon: <KanbanIcon />, title: 'Kanban View' });
        }

        if (showGantt) {
            availableViews.push({ type: 'gantt', icon: <GanttIcon />, title: 'Gantt View' });
        }

        return (
            <div style={styles.viewSwitcher}>
                {availableViews.map(({type, icon, title}) => {
                    if (type === 'kanban' && kanbanViews) {
                        return (
                             <div key={type} style={{ position: 'relative' }}>
                                <button
                                    onClick={() => {
                                        setViewType('kanban');
                                        handleDropdownToggle('kanban');
                                    }}
                                    style={{ ...styles.viewButton, ...(viewType === 'kanban' ? styles.viewButtonActive : {}) }}
                                    title={title}
                                    aria-pressed={viewType === 'kanban'}
                                >
                                    {icon}
                                </button>
                                {openDropdown === 'kanban' && renderKanbanDropdown()}
                            </div>
                        )
                    }
                    return (
                        <button
                            key={type}
                            onClick={() => setViewType(type)}
                            style={{ ...styles.viewButton, ...(viewType === type ? styles.viewButtonActive : {}) }}
                            title={title}
                            aria-pressed={viewType === type}
                        >
                           {icon}
                        </button>
                    )
                })}
            </div>
        );
    };

    const renderSortDropdown = () => {
        const groupedOptions = getGroupedSortOptions(sortOptions);
        const groupEntries = Object.entries(groupedOptions);
    
        return (
            <div style={{ ...styles.dropdownMenu, padding: 0 }} onMouseEnter={cancelCloseTimeout} onMouseLeave={startCloseTimeout}>
                <div style={styles.dropdownMenuMultiColumn}>
                    {groupEntries.map(([groupName, options]) => (
                        <div key={groupName}>
                            <h4 style={{ ...styles.multiFilterGroupTitle, marginBottom: '0.75rem' }}>{groupName}</h4>
                            {options.map(option => (
                                <button key={option} style={{...styles.dropdownMenuItem, padding: '0.5rem 0'}} onClick={() => { onSortChange(option); setOpenDropdown(null); }}>
                                    {option}
                                </button>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    const renderColumnsDropdown = () => {
        const columnGroups = getGroupedColumns(columnsConfig);
        const groupEntries = Object.entries(columnGroups);
    
        return (
            <div style={{ ...styles.dropdownMenu, padding: 0 }} onMouseEnter={cancelCloseTimeout} onMouseLeave={startCloseTimeout}>
                <div style={styles.dropdownMenuMultiColumn}>
                    {groupEntries.map(([groupName, columns]) => (
                        <div key={groupName}>
                            <h4 style={{ ...styles.multiFilterGroupTitle, marginBottom: '0.75rem' }}>{groupName}</h4>
                            {columns.map(column => (
                                <div key={column.id} style={{padding: '0.25rem 0'}}>
                                    <label style={styles.dropdownMenuItemCheckbox}>
                                        <input type="checkbox" checked={column.isVisible} onChange={() => handleColumnToggle(column.id)} />
                                        <span>{column.label}</span>
                                    </label>
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        );
    };


    return (
        <div style={{...styles.pageControlsContainer, justifyContent: showSearch ? 'space-between' : 'flex-end'}} ref={controlsRef}>
            {showSearch && (
                <div style={styles.searchInputContainer}>
                    <SearchIcon />
                    <input type="text" style={styles.searchInput} placeholder="Search..." value={searchTerm} onChange={(e) => onSearchChange(e.target.value)} />
                </div>
            )}
            <div style={styles.controlsGroup}>
                {customActions}
                {showFilter && (
                    <>
                        {isFilterActive && onClearAllFilters && (
                            <button
                                style={{ ...styles.controlButton, padding: '0.6rem' }}
                                onClick={onClearAllFilters}
                                title="Clear all filters"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                            </button>
                        )}
                        <div style={{ position: 'relative' }}>
                            <button style={styles.controlButton} onClick={() => handleDropdownToggle('filter')}>
                                <FilterIcon /> Filter
                            </button>
                            {isFilterActive && <span style={styles.controlButtonActiveDot} />}
                            {openDropdown === 'filter' && (multiFilterOptions ? renderMultiFilterDropdown() : renderSimpleDropdown(filterOptions, onFilterChange))}
                        </div>
                    </>
                )}
                {sortOptions.length > 0 && <div style={{ position: 'relative' }}>
                    <button style={styles.controlButton} onClick={() => handleDropdownToggle('sort')}><SortIcon /> Sort</button>
                    {openDropdown === 'sort' && renderSortDropdown()}
                </div>}
                
                {showColumnsButton && (
                    <div style={{ position: 'relative' }}>
                        <button style={styles.controlButton} onClick={() => handleDropdownToggle('columns')}><ColumnsIcon /> Columns</button>
                        {openDropdown === 'columns' && renderColumnsDropdown()}
                    </div>
                )}
                {showViewSwitcher && renderViewSwitcher()}
                
                <div style={{ position: 'relative' }}>
                    <button style={{...styles.controlButton, ...styles.controlButtonPrimary}} onClick={() => handleDropdownToggle('export')}><ExportIcon /> Export</button>
                    {openDropdown === 'export' && renderSimpleDropdown(['CSV', 'PDF', 'Excel'], (opt) => onExport(opt.toLowerCase() as any))}
                </div>
            </div>
        </div>
    );
};
