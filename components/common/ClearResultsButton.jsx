import { useState, useEffect } from 'react';

export default function ClearResultsButton({ onClick, label = "Clear Results", style = {}, showDescription = true }) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isSmallScreen, setIsSmallScreen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  const handleClick = onClick || (() => {
    localStorage.clear();
    window.location.reload();
  });

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      setIsScrolled(scrollTop > 100); // Hide description after scrolling 100px
    };

    const handleResize = () => {
      setIsSmallScreen(window.innerWidth <= 1300);
    };

    // Set initial values
    handleResize();

    window.addEventListener('scroll', handleScroll);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        right: "2%",
        top: "7%",
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        gap: "8px",
        zIndex: 1000,
        maxWidth: isSmallScreen ? "160px" : "220px",
        minWidth: isSmallScreen ? "80px" : "100px",
      }}
    >
      {showDescription && !isScrolled && !isMinimized && (
        <div
          style={{
            backgroundColor: "#F8FAFC",
            borderRadius: "8px",
            border: "1px solid #E2E8F0",
            padding: "12px 16px",
            width: "400px",
            boxSizing: "border-box",
            marginBottom: "8px",
            textAlign: "left",
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.08)",
            position: "relative",
          }}
        >
          {/* Minimize button */}
          <button
            onClick={() => setIsMinimized(true)}
            style={{
              position: "absolute",
              top: "8px",
              right: "8px",
              backgroundColor: "transparent",
              border: "none",
              cursor: "pointer",
              padding: "4px",
              borderRadius: "4px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#64748B",
              fontSize: "14px",
              fontWeight: "bold",
              transition: "background-color 0.2s ease, color 0.2s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "#F1F5F9";
              e.currentTarget.style.color = "#334155";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "transparent";
              e.currentTarget.style.color = "#64748B";
            }}
            title="Minimize"
          >
            ×
          </button>
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "8px",
              marginBottom: "8px",
            }}
          >
            <div
              style={{
                backgroundColor: "#1F2937",
                borderRadius: "50%",
                width: "20px",
                height: "20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                marginTop: "2px",
              }}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="2" fill="none" />
                <path d="M12 8v4" stroke="white" strokeWidth="2" strokeLinecap="round" />
                <path d="M12 16h.01" stroke="white" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <h4
                style={{
                  fontSize: "13px",
                  color: "#1E293B",
                  margin: "0 0 4px 0",
                  fontWeight: "700",
                  letterSpacing: "0.025em",
                }}
              >
                Clear Before New Task
              </h4>
              <p
                style={{
                  fontSize: "11px",
                  color: "#475569",
                  margin: 0,
                  fontWeight: "500",
                  lineHeight: "1.5",
                  textAlign: "left",
                }}
              >
                Clear the results before starting a new task by clicking the button below. This will also clear local storage and reload this page, which will get the verifier ready for the next run.
              </p>
            </div>
          </div>
        </div>
      )}


      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <button
          onClick={handleClick}
          style={{
            backgroundColor: "#a30d0d",
            border: "1px solid rgba(19, 16, 16, 0.5)",
            borderRadius: "4px",
            color: "white",
            fontWeight: "600",
            boxShadow: "0 4px 6px rgba(163, 13, 13, 0.4)",
            padding: isSmallScreen ? "4px 8px" : "6px 12px",
            fontSize: isSmallScreen ? "12px" : "14px",
            cursor: "pointer",
            transition: "background-color 0.2s ease, box-shadow 0.2s ease, transform 0.1s ease",
            width: "fit-content",
            minWidth: isSmallScreen ? "80px" : "100px",
            ...style,
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = "#8b0a0a";
            e.currentTarget.style.boxShadow = "0 6px 8px rgba(163, 13, 13, 0.6)";
            e.currentTarget.style.transform = "translateY(-1px)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "#a30d0d";
            e.currentTarget.style.boxShadow = "0 4px 6px rgba(163, 13, 13, 0.4)";
            e.currentTarget.style.transform = "translateY(0)";
          }}
          onMouseDown={(e) => {
            e.currentTarget.style.transform = "translateY(0px)";
          }}
          onMouseUp={(e) => {
            e.currentTarget.style.transform = "translateY(-1px)";
          }}
        >
          {label}
        </button>

        {/* Info icon - shown when minimized */}
        {isMinimized && (
          <button
            onClick={() => setIsMinimized(false)}
            style={{
              backgroundColor: "#1F2937",
              border: "1px solid rgba(31, 41, 55, 0.5)",
              borderRadius: "4px",
              width: "28px",
              height: isSmallScreen ? "24px" : "28px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              boxShadow: "0 4px 6px rgba(31, 41, 55, 0.4)",
              transition: "background-color 0.2s ease, box-shadow 0.2s ease, transform 0.1s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "#111827";
              e.currentTarget.style.boxShadow = "0 6px 8px rgba(31, 41, 55, 0.6)";
              e.currentTarget.style.transform = "translateY(-1px)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "#1F2937";
              e.currentTarget.style.boxShadow = "0 4px 6px rgba(31, 41, 55, 0.4)";
              e.currentTarget.style.transform = "translateY(0)";
            }}
            onMouseDown={(e) => {
              e.currentTarget.style.transform = "translateY(0px)";
            }}
            onMouseUp={(e) => {
              e.currentTarget.style.transform = "translateY(-1px)";
            }}
            title="Show information"
          >
            <svg
              width={isSmallScreen ? "12" : "14"}
              height={isSmallScreen ? "12" : "14"}
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="2" fill="none" />
              <path d="M12 16v-4" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <path d="M12 8h.01" stroke="white" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}