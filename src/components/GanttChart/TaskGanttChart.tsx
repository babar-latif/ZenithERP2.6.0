import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { Task, ColumnConfig } from '../../types';
import { styles } from '../../styles/componentStyles';
import { useAuth } from '../../context/AuthContext';
import { MaximizeIcon, MinimizeIcon } from '../../assets/icons';

// --- Constants and Configuration ---
const ROW_HEIGHT = 40;
const OVERSCAN_ROWS = 5;
const OVERSCAN_COLS = 20; 
const MIN_SIDEBAR_WIDTH = 200;
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// --- Helper Functions ---
const colorPalette = ['#4e79a7', '#f28e2c', '#e15759', '#76b7b2', '#59a14f', '#edc949', '#af7aa1', '#ff9da7', '#9c755f', '#bab0ab'];
const stringToHash = (str: string): number => { let hash = 0; for (let i = 0; i < str.length; i++) { hash = ((hash << 5) - hash) + str.charCodeAt(i); hash |= 0; } return Math.abs(hash); };
const getTaskColor = (taskId: string): string => colorPalette[stringToHash(taskId) % colorPalette.length];
const dateToISO = (date: Date) => date.toISOString().split('T')[0];
const getTaskPatternStyle = (status: Task['status']) => (styles[`taskPattern${status.replace(' ', '')}`] || {});
const formatDate = (dateString?: string) => dateString ? new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'N/A';
const renderTableCell = (task: Task, columnId: string, projectMap: Map<string, string>): React.ReactNode => {
    switch (columnId) {
        case 'name': return task.name;
        case 'project': return projectMap.get(task.projectId || '') || 'N/A';
        case 'startDate': return formatDate(task.startDate);
        case 'dueDate': return formatDate(task.dueDate);
        default: return task[columnId as keyof Task] as React.ReactNode || '';
    }
};

interface TaskGanttChartProps {
    tasks: Task[];
    columns: ColumnConfig[];
    onDateChange: (id: string, newStartDate: string, newEndDate: string) => void;
    onTaskDoubleClick: (task: Task) => void;
    nonWorkingDays: Set<string>;
    isFullScreen: boolean;
    setIsFullScreen: (isFullScreen: boolean) => void;
    projectMap: Map<string, string>;
}

type Interaction = {
    type: 'drag' | 'resize-right' | 'resize-left';
    taskId: string;
    startX: number;
    originalX: number;
    originalWidth: number;
};
type PreviewBar = {
    x: number; y: number; width: number;
    text: string; color: string; pattern: React.CSSProperties;
};
interface ColumnWidths {
    [key: string]: number;
}
type ZoomLevel = 'day' | 'week' | 'month';

// --- Memoized Child Components for Performance ---

const MemoizedSidebarRow = React.memo(({ task, columns, columnWidths, style, projectMap }: {
    task: Task;
    columns: ColumnConfig[];
    columnWidths: ColumnWidths;
    style: React.CSSProperties;
    projectMap: Map<string, string>;
}) => {
    return (
        <div style={{ ...styles.ganttSidebarRow, ...style }}>
            {columns.map(col => (
                <div key={col.id} style={{ ...styles.ganttSidebarCell, width: columnWidths[col.id] || 150 }} title={renderTableCell(task, col.id, projectMap)?.toString()}>
                    {renderTableCell(task, col.id, projectMap)}
                </div>
            ))}
        </div>
    );
});

const MemoizedGanttBar = React.memo(({
    task,
    style,
    onMouseDown,
    onTaskDoubleClick,
    isHovered,
    showResizeHandles,
    setHoveredTaskId
}: {
    task: Task;
    style: React.CSSProperties;
    onMouseDown: (e: React.MouseEvent, task: Task, type: Interaction['type']) => void;
    onTaskDoubleClick: (task: Task) => void;
    isHovered: boolean;
    showResizeHandles: boolean;
    setHoveredTaskId: (id: string | null) => void;
}) => {
    return (
        <div
            style={{ ...styles.ganttBarWrapper, ...style }}
            onMouseEnter={() => setHoveredTaskId(task.id)}
            onMouseLeave={() => setHoveredTaskId(null)}
        >
            <div
                style={{ ...styles.ganttBar, width: '100%', ...getTaskPatternStyle(task.status), backgroundColor: getTaskColor(task.id) }}
                onDoubleClick={() => onTaskDoubleClick(task)}
                onMouseDown={(e) => onMouseDown(e, task, 'drag')}
            >
                <div style={{ ...styles.ganttBarProgress, width: `${task.progress}%` }} />
                <span style={styles.ganttBarText}>{task.name}</span>
                {isHovered && showResizeHandles && (
                    <>
                        <div style={{ ...styles.ganttBarResizer, ...styles.ganttBarResizerLeft }} onMouseDown={(e) => onMouseDown(e, task, 'resize-left')} />
                        <div style={{ ...styles.ganttBarResizer, ...styles.ganttBarResizerRight }} onMouseDown={(e) => onMouseDown(e, task, 'resize-right')} />
                    </>
                )}
            </div>
        </div>
    );
});


// --- Main Gantt Chart Component ---
export const TaskGanttChart = ({ tasks, columns, onDateChange, onTaskDoubleClick, nonWorkingDays, isFullScreen, setIsFullScreen, projectMap }: TaskGanttChartProps) => {
    // --- State and Refs ---
    const { user } = useAuth();
    const [zoomLevel, setZoomLevel] = useState<ZoomLevel>('day');
    const [sidebarWidth, setSidebarWidth] = useState(350);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [scroll, setScroll] = useState({ top: 0, left: 0 });
    const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
    const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);
    const [interaction, setInteraction] = useState<Interaction | null>(null);
    const [previewBar, setPreviewBar] = useState<PreviewBar | null>(null);
    const [columnWidths, setColumnWidths] = useState<ColumnWidths>({});
    
    const ganttBodyRef = useRef<HTMLDivElement>(null);
    const sidebarHeaderRef = useRef<HTMLDivElement>(null);
    const sidebarBodyRef = useRef<HTMLDivElement>(null);
    const timelineHeaderRef = useRef<HTMLDivElement>(null);
    const timelineBodyRef = useRef<HTMLDivElement>(null);
    const isSyncingScroll = useRef(false);
    const resizeObserver = useRef<ResizeObserver | null>(null);
    const newDatesRef = useRef<{ startDate: string; endDate: string } | null>(null);

    // --- Derived State and Memoized Calculations ---
    const dayWidth = useMemo(() => {
        switch (zoomLevel) {
            case 'month': return 5;
            case 'week': return 14;
            case 'day': default: return 30;
        }
    }, [zoomLevel]);
    
    const visibleColumns = useMemo(() => columns.filter(c => c.isVisible && c.id !== 'actions'), [columns]);
    const taskMap = useMemo(() => new Map(tasks.map(t => [t.id, t])), [tasks]);
    const taskIdToIndexMap = useMemo(() => new Map(tasks.map((t, i) => [t.id, i])), [tasks]);

    const { timelineStart, timelineEnd, totalDays } = useMemo(() => {
        if (tasks.length === 0) {
            const start = new Date();
            const end = new Date();
            end.setDate(start.getDate() + 30);
            return { timelineStart: start, timelineEnd: end, totalDays: 30 };
        }
        let minDate: Date | null = null;
        let maxDate: Date | null = null;
        tasks.forEach(task => {
            if (task.startDate) {
                const start = new Date(task.startDate);
                if (!minDate || start < minDate) minDate = start;
            }
            if (task.dueDate) {
                const end = new Date(task.dueDate);
                if (!maxDate || end > maxDate) maxDate = end;
            }
        });
        if (!minDate || !maxDate) {
            minDate = new Date();
            maxDate = new Date();
            maxDate.setDate(minDate.getDate() + 30);
        }
        minDate.setDate(minDate.getDate() - 7);
        maxDate.setDate(maxDate.getDate() + 7);
        const days = Math.max(1, Math.ceil((maxDate.getTime() - minDate.getTime()) / (1000 * 3600 * 24)));
        return { timelineStart: minDate, timelineEnd: maxDate, totalDays: days };
    }, [tasks]);

    // --- Virtualization Calculations ---
    const startRow = Math.max(0, Math.floor(scroll.top / ROW_HEIGHT) - OVERSCAN_ROWS);
    const endRow = Math.min(tasks.length, startRow + Math.ceil(viewportSize.height / ROW_HEIGHT) + OVERSCAN_ROWS * 2);
    const startCol = Math.max(0, Math.floor(scroll.left / dayWidth) - OVERSCAN_COLS);
    const endCol = Math.min(totalDays, startCol + Math.ceil(viewportSize.width / dayWidth) + OVERSCAN_COLS * 2);

    const today = useMemo(() => {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        return d;
    }, []);
    const daysFromStartToToday = useMemo(() => (today.getTime() - timelineStart.getTime()) / 864e5, [today, timelineStart]);
    const todayOffset = useMemo(() => daysFromStartToToday * dayWidth, [daysFromStartToToday, dayWidth]);
    const totalSidebarContentWidth = useMemo(() => visibleColumns.reduce((sum, col) => sum + (columnWidths[col.id] || 0), 0), [visibleColumns, columnWidths]);
    
    // --- Mouse Interaction Handlers ---
    const handleMouseDown = useCallback((e: React.MouseEvent, task: Task, type: Interaction['type']) => {
        e.stopPropagation();
        if (user?.role !== 'Admin' || !task.startDate || !task.dueDate) return;

        const start = new Date(task.startDate);
        const end = new Date(task.dueDate);
        const originalStartDays = (start.getTime() - timelineStart.getTime()) / 864e5;
        const originalDurationDays = Math.max(1, ((end.getTime() - start.getTime()) / 864e5) + 1);

        setInteraction({
            type,
            taskId: task.id,
            startX: e.clientX,
            originalX: originalStartDays * dayWidth,
            originalWidth: originalDurationDays * dayWidth,
        });
    }, [user, timelineStart, dayWidth]);

    const handleColumnResizeMouseDown = useCallback((e: React.MouseEvent, columnId: string) => {
        e.preventDefault();
        e.stopPropagation();
        const startX = e.clientX;
        const startWidth = columnWidths[columnId];

        const handleMouseMove = (me: MouseEvent) => {
            const newWidth = startWidth + (me.clientX - startX);
            setColumnWidths(prev => ({ ...prev, [columnId]: Math.max(50, newWidth) }));
        };

        const handleMouseUp = () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    }, [columnWidths]);

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!interaction) return;

            const deltaX = e.clientX - interaction.startX;
            const deltaDays = Math.round(deltaX / dayWidth);
            const task = taskMap.get(interaction.taskId);
            if (!task) return;

            let newStartDays: number, newDurationDays: number;
            const originalStartDays = interaction.originalX / dayWidth;
            const originalDurationDays = interaction.originalWidth / dayWidth;
            
            if (interaction.type === 'drag') {
                newStartDays = originalStartDays + deltaDays;
                newDurationDays = originalDurationDays;
            } else if (interaction.type === 'resize-right') {
                newStartDays = originalStartDays;
                newDurationDays = Math.max(1, originalDurationDays + deltaDays);
            } else { // resize-left
                const newEndDays = originalStartDays + originalDurationDays;
                newStartDays = Math.min(originalStartDays + deltaDays, newEndDays - 1);
                newDurationDays = newEndDays - newStartDays;
            }

            const newStartDate = new Date(timelineStart.getTime() + newStartDays * 864e5);
            const newEndDate = new Date(newStartDate.getTime() + (newDurationDays - 1) * 864e5);
            newDatesRef.current = { startDate: dateToISO(newStartDate), endDate: dateToISO(newEndDate) };

            setPreviewBar({
                x: newStartDays * dayWidth,
                y: taskIdToIndexMap.get(interaction.taskId)! * ROW_HEIGHT + 5,
                width: newDurationDays * dayWidth,
                text: `${formatDate(newDatesRef.current.startDate)} - ${formatDate(newDatesRef.current.endDate)}`,
                color: getTaskColor(task.id),
                pattern: getTaskPatternStyle(task.status),
            });
        };

        const handleMouseUp = () => {
            if (interaction && newDatesRef.current) {
                onDateChange(interaction.taskId, newDatesRef.current.startDate, newDatesRef.current.endDate);
            }
            setInteraction(null);
            setPreviewBar(null);
            newDatesRef.current = null;
        };

        if (interaction) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [interaction, dayWidth, timelineStart, taskMap, taskIdToIndexMap, onDateChange]);


    // --- General Effects ---
    useEffect(() => {
        const initialWidths: ColumnWidths = {};
        visibleColumns.forEach(c => { initialWidths[c.id] = c.width || 150; });
        setColumnWidths(initialWidths);
    }, [visibleColumns]);

    useEffect(() => {
        const container = ganttBodyRef.current;
        if (!container) return;
        const setInitialSidebarWidth = () => {
            if (container.clientWidth > 0) {
                setSidebarWidth(container.clientWidth * 0.3);
            }
        };

        setInitialSidebarWidth();
        const bodyEl = timelineBodyRef.current;
        if (!bodyEl) return;
        
        const updateViewport = () => {
            setViewportSize({ width: bodyEl.clientWidth, height: bodyEl.clientHeight });
        };
        updateViewport();
        bodyEl.scrollLeft = todayOffset - (bodyEl.clientWidth / 2);

        resizeObserver.current = new ResizeObserver(() => {
            updateViewport();
            setInitialSidebarWidth();
        });
        resizeObserver.current.observe(bodyEl);
        resizeObserver.current.observe(container);

        return () => resizeObserver.current?.disconnect();
    }, [todayOffset]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isFullScreen) {
                setIsFullScreen(false);
            }
        };

        if (isFullScreen) {
            document.addEventListener('keydown', handleKeyDown);
        }

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isFullScreen, setIsFullScreen]);

    // --- Scroll Handlers ---
    const handleTimelineScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
        if (isSyncingScroll.current) return;
        const { scrollTop, scrollLeft } = e.currentTarget;
        setScroll({ top: scrollTop, left: scrollLeft });
        
        isSyncingScroll.current = true;
        requestAnimationFrame(() => {
            if (sidebarBodyRef.current) sidebarBodyRef.current.scrollTop = scrollTop;
            isSyncingScroll.current = false;
        });
    }, []);

    const handleSidebarScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
        if (isSyncingScroll.current) return;
        const { scrollTop, scrollLeft } = e.currentTarget;
        setScroll(prev => ({ ...prev, top: scrollTop }));

        isSyncingScroll.current = true;
        requestAnimationFrame(() => {
            if (timelineBodyRef.current) timelineBodyRef.current.scrollTop = scrollTop;
            if (sidebarHeaderRef.current) sidebarHeaderRef.current.scrollLeft = scrollLeft;
            isSyncingScroll.current = false;
        });
    }, []);

    const handleSidebarResize = useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        const startX = e.clientX;
        const startWidth = sidebarWidth;

        const handleMouseMove = (me: MouseEvent) => {
            setSidebarWidth(Math.max(MIN_SIDEBAR_WIDTH, startWidth + (me.clientX - startX)));
        };

        const handleMouseUp = () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    }, [sidebarWidth]);

    // --- Render Functions ---
    const renderHeader = useMemo(() => {
        const topRowItems: React.ReactNode[] = [];
        const bottomRowItems: React.ReactNode[] = [];
    
        if (zoomLevel === 'day') {
            const monthMap = new Map<string, number>();
            for (let i = 0; i < totalDays; i++) {
                const date = new Date(timelineStart);
                date.setDate(date.getDate() + i);
                const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
                monthMap.set(monthKey, (monthMap.get(monthKey) || 0) + 1);
    
                const dayOfWeek = date.getDay();
                const isNonWorking = dayOfWeek === 0 || dayOfWeek === 6 || nonWorkingDays.has(dateToISO(date));
                bottomRowItems.push(<div key={`day-${i}`} style={{ ...styles.ganttTimelineDay, width: dayWidth, ...(isNonWorking ? styles.ganttTimelineDayNonWorking : {}) }}>{date.getDate()}</div>);
            }
            for (const [key, days] of monthMap.entries()) {
                const [year, month] = key.split('-');
                topRowItems.push(<div key={`month-${key}`} style={{ ...styles.ganttTimelineMonth, width: days * dayWidth }}>{`${MONTH_NAMES[parseInt(month)]} ${year}`}</div>);
            }
        } else if (zoomLevel === 'week') {
            let weekStartDate = new Date(timelineStart);
            let weekCounter = 1;
             while (weekStartDate < timelineEnd) {
                bottomRowItems.push(<div key={`week-${weekCounter}`} style={{ ...styles.ganttTimelineDay, width: 7 * dayWidth, justifyContent: 'center' }}>W{weekCounter++}</div>);
                weekStartDate.setDate(weekStartDate.getDate() + 7);
            }
            let currentMonth = -1;
            for (let i = 0; i < totalDays; i++) {
                const date = new Date(timelineStart);
                date.setDate(date.getDate() + i);
                if (date.getMonth() !== currentMonth) {
                    currentMonth = date.getMonth();
                    const daysInMonth = new Date(date.getFullYear(), currentMonth + 1, 0).getDate();
                    topRowItems.push(<div key={`month-${i}`} style={{...styles.ganttTimelineMonth, width: daysInMonth * dayWidth, flexShrink: 0}}>{MONTH_NAMES[currentMonth]} {date.getFullYear()}</div>)
                }
            }
        } else { // Simplified month/year logic
            let currentDate = new Date(timelineStart);
            while(currentDate < timelineEnd){
                const year = currentDate.getFullYear();
                const month = currentDate.getMonth();
                const daysInMonth = new Date(year, month + 1, 0).getDate();
                bottomRowItems.push(<div key={currentDate.toISOString()} style={{...styles.ganttTimelineDay, width: daysInMonth * dayWidth, justifyContent: 'center'}}>{MONTH_NAMES[month]}</div>);
                currentDate.setMonth(currentDate.getMonth() + 1);
            }
        }
    
        return (
            <div style={{ position: 'relative', width: totalDays * dayWidth }}>
                <div style={styles.ganttTimelineMonths}>{topRowItems}</div>
                <div style={styles.ganttTimelineDays}>{bottomRowItems}</div>
            </div>
        );
    }, [dayWidth, zoomLevel, timelineStart, totalDays, nonWorkingDays, timelineEnd]);

    const renderDependencyLines = useMemo(() => {
        const lines = [];
        for (let i = startRow; i < endRow; i++) {
            const task = tasks[i];
            if (!task || !task.dependencies || task.dependencies.length === 0 || !task.startDate) continue;

            const dependentIndex = i;
            const dependentStartDate = new Date(task.startDate);

            for (const prereqId of task.dependencies) {
                const prereqTask = taskMap.get(prereqId);
                const prereqIndex = taskIdToIndexMap.get(prereqId);

                if (!prereqTask || prereqIndex === undefined || !prereqTask.dueDate) continue;
                
                const prereqEndDate = new Date(prereqTask.dueDate);
                const hasConflict = dependentStartDate < prereqEndDate;
                
                const prereqEndOffset = ((prereqEndDate.getTime() - timelineStart.getTime()) / 864e5 + 1) * dayWidth;
                const dependentStartOffset = (dependentStartDate.getTime() - timelineStart.getTime()) / 864e5 * dayWidth;

                const y1 = prereqIndex * ROW_HEIGHT + ROW_HEIGHT / 2;
                const y2 = dependentIndex * ROW_HEIGHT + ROW_HEIGHT / 2;
                
                const pathData = `M ${prereqEndOffset} ${y1} L ${prereqEndOffset + 15} ${y1} L ${prereqEndOffset + 15} ${y2} L ${dependentStartOffset} ${y2}`;

                lines.push(
                    <path
                        key={`${prereqId}-${task.id}`}
                        d={pathData}
                        style={hasConflict ? styles.ganttDependencyLineConflict : styles.ganttDependencyLine}
                        markerEnd={hasConflict ? "url(#arrow-conflict)" : "url(#arrow-normal)"}
                    />
                );
            }
        }
        return lines;
    }, [startRow, endRow, tasks, taskMap, taskIdToIndexMap, timelineStart, dayWidth]);

    const gridLines = useMemo(() => {
        const lines = [];
        for (let i = startCol; i <= endCol; i++) {
            const date = new Date(timelineStart);
            date.setDate(date.getDate() + i);
            const isNW = date.getDay() % 6 === 0 || nonWorkingDays.has(dateToISO(date));
            lines.push(<div key={`gl-${i}`} style={{...styles.ganttGridLine, width: dayWidth, left: i * dayWidth, position: 'absolute', ...(isNW ? styles.ganttGridLineNonWorking : {})}} />);
        }
        return lines;
    }, [startCol, endCol, timelineStart, nonWorkingDays, dayWidth]);

    // FIX: Changed user?.role to user in the dependency array for stability and to prevent potential type issues.
    const taskBars = useMemo(() => {
        const bars = [];
        for (let i = startRow; i < endRow; i++) {
            const task = tasks[i];
            if (!task || !task.startDate || !task.dueDate) continue;
            
            const start = new Date(task.startDate);
            const end = new Date(task.dueDate);
            const startOffsetDays = (start.getTime() - timelineStart.getTime()) / 864e5;
            const durationDays = Math.max(1, ((end.getTime() - start.getTime()) / 864e5) + 1);

            const x = startOffsetDays * dayWidth;
            const width = durationDays * dayWidth;
            
            if (x + width < scroll.left - (OVERSCAN_COLS * dayWidth) || x > scroll.left + viewportSize.width + (OVERSCAN_COLS * dayWidth)) continue;

            const isInteracting = interaction?.taskId === task.id;

            bars.push(
                <MemoizedGanttBar
                    key={task.id}
                    task={task}
                    style={{ top: i * ROW_HEIGHT, left: x, width, opacity: isInteracting ? 0.3 : 1 }}
                    onMouseDown={handleMouseDown}
                    onTaskDoubleClick={onTaskDoubleClick}
                    isHovered={hoveredTaskId === task.id}
                    showResizeHandles={user?.role === 'Admin'}
                    setHoveredTaskId={setHoveredTaskId}
                />
            );
        }
        return bars;
    }, [startRow, endRow, tasks, timelineStart, dayWidth, scroll.left, viewportSize.width, interaction, onTaskDoubleClick, handleMouseDown, hoveredTaskId, user]);
    
    const sidebarRows = useMemo(() => {
        const rows = [];
        for (let i = startRow; i < endRow; i++) {
            const task = tasks[i];
            if (!task) continue;
            rows.push(
                <MemoizedSidebarRow
                    key={task.id}
                    task={task}
                    columns={visibleColumns}
                    columnWidths={columnWidths}
                    style={{ position: 'absolute', top: i * ROW_HEIGHT, width: '100%' }}
                    projectMap={projectMap}
                />
            );
        }
        return rows;
    }, [startRow, endRow, tasks, visibleColumns, columnWidths, projectMap]);

    return (
        <div style={{...styles.ganttContainer, ...(isFullScreen ? { border: 'none', borderRadius: 0 } : {})}}>
            <div style={styles.ganttControls}>
                <div style={styles.zoomSelector}>
                    {(['day', 'week', 'month'] as ZoomLevel[]).map(level => (
                        <button
                            key={level}
                            style={zoomLevel === level ? {...styles.zoomButton, ...styles.zoomButtonActive} : styles.zoomButton}
                            onClick={() => setZoomLevel(level)}
                        >
                            {level.charAt(0).toUpperCase() + level.slice(1)}
                        </button>
                    ))}
                </div>
                <button
                    style={{...styles.controlButton, padding: '0.6rem'}}
                    onClick={() => setIsFullScreen(!isFullScreen)}
                    title={isFullScreen ? 'Exit Full Screen' : 'Enter Full Screen'}
                >
                    {isFullScreen ? <MinimizeIcon /> : <MaximizeIcon />}
                </button>
            </div>
            <div ref={ganttBodyRef} style={styles.ganttChartBody}>
                {!isSidebarCollapsed && (
                    <>
                        <div style={{ ...styles.ganttSidebar, width: sidebarWidth }}>
                            <div ref={sidebarHeaderRef} style={styles.ganttSidebarHeader}>
                                <div style={{ display: 'flex', width: totalSidebarContentWidth }}>
                                    {visibleColumns.map(col => (
                                        <div key={col.id} style={{ ...styles.ganttSidebarHeaderCell, width: columnWidths[col.id] || 150, flexShrink: 0 }}>
                                            {col.label}
                                            <div 
                                                style={styles.ganttSidebarHeaderCellResizer}
                                                onMouseDown={(e) => handleColumnResizeMouseDown(e, col.id)}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div ref={sidebarBodyRef} onScroll={handleSidebarScroll} style={styles.ganttSidebarBody}>
                                <div style={{ position: 'relative', height: tasks.length * ROW_HEIGHT, width: totalSidebarContentWidth }}>
                                    {sidebarRows}
                                </div>
                            </div>
                        </div>
                        <div style={styles.ganttResizer} onMouseDown={handleSidebarResize} />
                    </>
                )}
                <div style={styles.ganttTimelineWrapper}>
                    <div ref={timelineHeaderRef} style={{...styles.ganttTimelineHeaderContainer, overflow: 'hidden' }}>
                         <div style={{ position: 'relative', transform: `translateX(-${scroll.left}px)` }}>
                            {renderHeader}
                        </div>
                    </div>
                    <div ref={timelineBodyRef} onScroll={handleTimelineScroll} style={styles.ganttTimelineBody}>
                        <div style={{ position: 'relative', width: totalDays * dayWidth, height: tasks.length * ROW_HEIGHT }}>
                            {gridLines}
                            {todayOffset >= 0 && <div style={{...styles.ganttTodayMarker, left: todayOffset }} />}
                            {taskBars}
                            <svg width={totalDays * dayWidth} height={tasks.length * ROW_HEIGHT} style={styles.ganttDependencySvgLayer}>
                                <defs>
                                    <marker id="arrow-normal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                                        <path d="M 0 0 L 10 5 L 0 10 z" style={styles.ganttDependencyArrow} />
                                    </marker>
                                    <marker id="arrow-conflict" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                                        <path d="M 0 0 L 10 5 L 0 10 z" style={styles.ganttDependencyArrowConflict} />
                                    </marker>
                                </defs>
                                {renderDependencyLines}
                            </svg>
                            {previewBar && <div style={{...styles.ganttPreviewBar, left: previewBar.x, top: previewBar.y, width: previewBar.width, ...previewBar.pattern, backgroundColor: previewBar.color, opacity: 0.7}}>{previewBar.text}</div>}
                        </div>
                    </div>
                </div>
                 <button
                    style={{
                        ...styles.ganttCollapseButton,
                        left: isSidebarCollapsed ? 0 : sidebarWidth,
                        transition: 'left 0.3s ease',
                    }}
                    onClick={() => setIsSidebarCollapsed(prev => !prev)}
                    title={isSidebarCollapsed ? "Expand Task List" : "Collapse Task List"}
                >
                    {isSidebarCollapsed ? '»' : '«'}
                </button>
            </div>
        </div>
    );
};