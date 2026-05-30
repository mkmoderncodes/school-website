import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Minus } from "lucide-react";

/**
 * Reusable Accordion component.
 *
 * Props:
 *   items     – array of { id, question/title, answer/content, category? }
 *   allowMultiple – if true, multiple items can be open simultaneously (default false)
 *   variant   – 'default' | 'bordered' | 'minimal'
 */
const Accordion = ({
  items = [],
  allowMultiple = false,
  variant = "default",
  className = "",
}) => {
  const [openItems, setOpenItems] = useState([]);

  const isOpen = (id) => openItems.includes(id);

  const toggle = (id) => {
    if (allowMultiple) {
      setOpenItems((prev) =>
        prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
      );
    } else {
      setOpenItems((prev) => (prev.includes(id) ? [] : [id]));
    }
  };

  const wrapperStyles = {
    default: "space-y-2",
    bordered:
      "border border-gray-200 rounded-sm overflow-hidden divide-y divide-gray-200",
    minimal: "space-y-0 divide-y divide-gray-100",
  };

  const itemStyles = {
    default: "border border-gray-200 rounded-sm overflow-hidden",
    bordered: "",
    minimal: "",
  };

  const headerStyles = {
    default:
      "w-full flex items-center justify-between px-6 py-4 text-left bg-white hover:bg-gray-50 transition-colors",
    bordered:
      "w-full flex items-center justify-between px-6 py-4 text-left bg-white hover:bg-gray-50 transition-colors",
    minimal:
      "w-full flex items-center justify-between px-0 py-4 text-left hover:text-gold-700 transition-colors",
  };

  return (
    <div className={`${wrapperStyles[variant]} ${className}`}>
      {items.map((item) => {
        const id = item.id ?? item.question ?? item.title;
        const title = item.question ?? item.title;
        const body = item.answer ?? item.content;
        const open = isOpen(id);

        return (
          <div key={id} className={itemStyles[variant]}>
            <button
              onClick={() => toggle(id)}
              className={headerStyles[variant]}
              aria-expanded={open}
            >
              <span
                className={`font-sans text-sm font-semibold pr-4 text-left ${open ? "text-gold-700" : "text-navy-900"}`}
              >
                {title}
              </span>
              <span
                className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                  open ? "bg-gold-600 text-white" : "bg-gray-100 text-gray-500"
                }`}
              >
                {open ? (
                  <Minus size={13} strokeWidth={2.5} />
                ) : (
                  <Plus size={13} strokeWidth={2.5} />
                )}
              </span>
            </button>

            <AnimatePresence initial={false}>
              {open && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div
                    className={`font-sans text-sm text-gray-600 leading-relaxed border-t border-gray-100 ${
                      variant === "minimal"
                        ? "px-0 pb-4 pt-2"
                        : "px-6 pb-5 pt-3"
                    }`}
                  >
                    {body}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
};

export default Accordion;
