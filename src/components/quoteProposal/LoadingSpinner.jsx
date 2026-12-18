
export default function LoadingSpinner({ text = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 space-y-4">
      <div className="bizpole-spinner-wrapper">
        {/* Outer arc */}
        <div className="bizpole-spinner-outer">
          <svg viewBox="0 0 64 64" width="64" height="64">
            <path
              d="M 8 32 A 24 24 0 0 1 56 32"
              fill="none"
              stroke="#F3C625"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Inner arc */}
        <div className="bizpole-spinner-inner">
          <svg viewBox="0 0 64 64" width="40" height="40">
            <path
              d="M 14 32 A 18 18 0 0 1 50 32"
              fill="none"
              stroke="#F3C625"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>

      <style>{`
        .bizpole-spinner-wrapper {
          position: relative;
          width: 64px;
          height: 64px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .bizpole-spinner-outer {
          position: absolute;
          width: 64px;
          height: 64px;
          animation: bizpole-spin 1.2s linear infinite;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .bizpole-spinner-inner {
          position: absolute;
          width: 40px;
          height: 40px;
          animation: bizpole-spin-reverse 1.5s linear infinite;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        @keyframes bizpole-spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        @keyframes bizpole-spin-reverse {
          0% { transform: rotate(360deg); }
          100% { transform: rotate(0deg); }
        }
      `}</style>

      <span className="text-gray-700 font-medium text-sm">{text}</span>
    </div>
  );
}