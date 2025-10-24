import { useState, useEffect, useRef } from "react";

const MultiSelectDropdown = ({ options = [], selectedValues = [], onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const toggleDropdown = (e) => {
    if (e) e.stopPropagation();
    setIsOpen((prev) => !prev);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleCheckboxChange = (value) => {
    const valueStr = String(value);
    const selectedValuesStr = selectedValues.map(String);

    const isSelected = selectedValuesStr.includes(valueStr);
    let newSelectedValues;

    if (isSelected) {
      newSelectedValues = selectedValues.filter(val => String(val) !== valueStr);
    } else {
      newSelectedValues = [...selectedValues, valueStr];
    }

    onChange(newSelectedValues);
  };

  const handleSelectAll = (e) => {
    e.stopPropagation();

    const selectedValuesStr = selectedValues.map(String);

    if (selectedValuesStr.length === options.length) {
      onChange([]);
    } else {
      onChange(options.map((opt) => String(opt.value)));
    }
  };

  const getDisplayText = () => {
    if (!selectedValues || selectedValues.length === 0) return "Select Groups";
    if (!options || options.length === 0) return "Select Groups";

    const selectedValuesStr = selectedValues.map(String);
    const selectedLabels = options
      .filter((opt) => selectedValuesStr.includes(String(opt.value)))
      .map((opt) => opt.label);

    // Adjust truncation based on screen size
    const isMobile = window.innerWidth < 768;
    const maxLength = isMobile ? 25 : 50;
    const text = selectedLabels.join(", ");
    return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;
  };

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <button
        type="button"
        onClick={toggleDropdown}
        className="w-full border border-gray-300 rounded px-2 py-1.5 md:px-3 md:py-2 text-left bg-white text-sm"
      >
        {getDisplayText()}
      </button>

      {isOpen && (
        <div 
          className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded shadow max-h-40 md:max-h-60 overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Select All */}
          <div className="p-1.5 md:p-2 border-b">
            <label className="flex items-center space-x-2 cursor-pointer text-sm">
              <input
                type="checkbox"
                checked={selectedValues.length > 0 && selectedValues.length === options.length}
                onChange={handleSelectAll}
                className="h-3.5 w-3.5 md:h-4 md:w-4"
              />
              <span>Select All</span>
            </label>
          </div>

          {/* Individual Options */}
          <div className="p-1.5 md:p-2 space-y-0.5 md:space-y-1">
            {options.map((opt) => {
              const optValueStr = String(opt.value);
              return (
                <label key={optValueStr} className="flex items-center space-x-2 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    value={optValueStr}
                    checked={selectedValues.map(String).includes(optValueStr)}
                    onChange={(e) => {
                      e.stopPropagation();
                      handleCheckboxChange(optValueStr);
                    }}
                    className="h-3.5 w-3.5 md:h-4 md:w-4"
                  />
                  <span className="truncate">{opt.label}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default MultiSelectDropdown;
