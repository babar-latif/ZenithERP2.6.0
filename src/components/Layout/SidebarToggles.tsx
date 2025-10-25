import React from 'react';
import { styles } from '../../styles/componentStyles';

export const RightSidebarToggleButton = ({ onClick, isVisible }: { onClick: () => void, isVisible: boolean }) => {
    const toggleStyle: React.CSSProperties = {
        ...styles.rightSidebarToggle,
        right: isVisible ? '350px' : '0px',
        borderTopRightRadius: isVisible ? '0' : '8px',
        borderBottomRightRadius: isVisible ? '0' : '8px',
        borderTopLeftRadius: isVisible ? '8px' : '0',
        borderBottomLeftRadius: isVisible ? '8px' : '0',
        borderRight: isVisible ? '1px solid var(--light-grey)' : 'none',
        borderLeft: isVisible ? 'none' : '1px solid var(--light-grey)',
    };

    return (
        <button style={toggleStyle} onClick={onClick} title={isVisible ? "Hide Library" : "Show Library"}>
            {isVisible ? '»' : '«'}
        </button>
    );
};

export const LeftSidebarToggleButton = ({ onClick, isExpanded }: { onClick: () => void, isExpanded: boolean }) => {
    const leftPosition = isExpanded ? '180px' : '60px';
    const toggleStyle: React.CSSProperties = {
        ...styles.leftSidebarToggleButton,
        left: leftPosition,
        borderTopRightRadius: '8px',
        borderBottomRightRadius: '8px',
        borderTopLeftRadius: '0px',
        borderBottomLeftRadius: '0px',
        borderLeft: 'none',
        borderRight: '1px solid var(--light-grey)',
    };

    return (
        <button style={toggleStyle} onClick={onClick} title={isExpanded ? "Collapse Menu" : "Expand Menu"}>
            {isExpanded ? '«' : '»'}
        </button>
    );
};