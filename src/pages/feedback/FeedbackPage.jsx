// Ported from Bizpole-One-Client src/Layouts/SuperAdmin/pages/Feedback/FeedbackPage.tsx (customer-site copy).
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
const apiUrl = String(import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
const FeedbackPage = () => {
    const { token } = useParams();
    const [questions, setQuestions] = useState([]);
    const [metadata, setMetadata] = useState(null);
    const [ratingMax, setRatingMax] = useState(10);
    const [answers, setAnswers] = useState({});
    const [hovered, setHovered] = useState({});
    const [suggestion, setSuggestion] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    useEffect(() => {
        if (!token)
            return;
        fetch(`${apiUrl}/feedback/${token}`)
            .then((r) => r.json())
            .then((data) => {
            if (data.questions) {
                setQuestions(data.questions);
                setMetadata(data.metadata);
                if (data.ratingScale) {
                    const max = parseInt(data.ratingScale.split("-")[1]);
                    if (!isNaN(max))
                        setRatingMax(max);
                }
            }
            else {
                setError(data.message || "Invalid or expired link.");
            }
        })
            .catch(() => setError("Failed to load feedback form."))
            .finally(() => setLoading(false));
    }, [token]);
    const handleAnswer = (questionId, value, type) => {
        const normalized = type === "rating"
            ? String(Math.round((Number(value) / ratingMax) * 10))
            : value;
        setAnswers((prev) => ({ ...prev, [questionId]: normalized }));
    };
    const handleSubmit = async () => {
        // Check all questions are answered
        const unanswered = questions.filter((q) => !answers[q.id]?.trim());
        if (unanswered.length > 0) {
            setError("Please answer all questions before submitting.");
            return;
        }
        setSubmitting(true);
        setError(null);
        const answersPayload = questions.map((q) => ({
            question: q.questionText,
            answer: answers[q.id] || "",
            category: q.category,
            type: q.questionType,
        }));
        if (suggestion.trim()) {
            answersPayload.push({
                question: "Suggestions",
                answer: suggestion.trim(),
                category: "Suggestion",
                type: "text",
            });
        }
        const payload = { token, answers: answersPayload };
        try {
            const res = await fetch(`${apiUrl}/feedback/submit`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (res.ok) {
                setSubmitted(true);
            }
            else {
                setError(data.message || "Submission failed.");
            }
        }
        catch {
            setError("Network error. Please try again.");
        }
        finally {
            setSubmitting(false);
        }
    };
    if (loading) {
        return (<div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Loading feedback form...</p>
      </div>);
    }
    if (error && questions.length === 0) {
        return (<div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white rounded-2xl shadow p-8 max-w-md text-center space-y-3">
          <div className="text-4xl">⚠️</div>
          <h2 className="text-lg font-semibold text-gray-800">Link Unavailable</h2>
          <p className="text-sm text-gray-500">{error}</p>
        </div>
      </div>);
    }
    if (submitted) {
        return (<div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white rounded-2xl shadow p-8 max-w-md text-center space-y-4">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
            <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/>
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-800">Thank you for your feedback!</h2>
          <p className="text-sm text-gray-500">Your responses have been submitted successfully.</p>
        </div>
      </div>);
    }
    return (<div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-yellow-600 rounded-2xl p-6">
          <h1 className="text-xl font-bold text-gray-900">Service Feedback</h1>
          {metadata?.ServiceName && (<p className="text-sm text-gray-700 mt-1">Service: <span className="font-medium">{metadata.ServiceName}</span></p>)}
        </div>

        {/* Progress */}
        <div className="flex justify-between text-xs text-gray-400 px-1">
          <span>{questions.length} question{questions.length !== 1 ? "s" : ""}</span>
          <span>{Object.keys(answers).length} of {questions.length} answered</span>
        </div>

        {/* Questions — card + badge design */}
        <div className="space-y-3">
          {questions.map((q, idx) => {
            const answered = !!answers[q.id]?.trim();
            return (<div key={q.id} className={`rounded-2xl border p-5 space-y-3 transition-colors ${answered ? "border-yellow-400 bg-yellow-50/40" : "border-gray-100 bg-white shadow-sm"}`}>
                <div className="flex items-start gap-3">
                  <span className={`shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${answered ? "bg-yellow-400 text-gray-900" : "bg-gray-100 text-gray-500"}`}>
                    {idx + 1}
                  </span>
                  <p className="text-sm font-medium text-gray-800 leading-snug">{q.questionText}</p>
                </div>

                {q.questionType === "rating" && (<div className="space-y-1 pl-9">
                    <div className="flex gap-1">
                      {Array.from({ length: ratingMax }, (_, i) => i + 1).map((n) => {
                        const selectedRaw = answers[q.id] ? Math.round((Number(answers[q.id]) / 10) * ratingMax) : 0;
                        const active = hovered[q.id] ? n <= hovered[q.id] : n <= selectedRaw;
                        return (<button key={n} onClick={() => handleAnswer(q.id, String(n), "rating")} onMouseEnter={() => setHovered((h) => ({ ...h, [q.id]: n }))} onMouseLeave={() => setHovered((h) => ({ ...h, [q.id]: 0 }))} className="p-0.5 transition-transform hover:scale-110" aria-label={`Rate ${n}`}>
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-7 h-7" fill={active ? "#f3c625" : "none"} stroke={active ? "#f3c625" : "#d1d5db"} strokeWidth="1.5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.562.562 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"/>
                            </svg>
                          </button>);
                    })}
                    </div>
                    <div className="flex justify-between text-[11px] text-gray-400 px-1">
                      <span>Poor</span>
                      <span>Excellent</span>
                    </div>
                  </div>)}

                {q.questionType === "text" && (<div className="pl-9">
                    <textarea rows={3} className="w-full border border-gray-200 rounded-xl px-4 py-2 text-sm text-gray-700 focus:outline-none focus:border-yellow-400 resize-none" placeholder="Type your answer..." value={answers[q.id] || ""} onChange={(e) => handleAnswer(q.id, e.target.value)}/>
                  </div>)}

                {q.questionType === "options" && Array.isArray(q.options) && (<div className="pl-9 space-y-2">
                    {q.options.map((opt) => (<label key={opt} className="flex items-center gap-3 cursor-pointer group">
                        <input type="radio" name={`q_${q.id}`} value={opt} checked={answers[q.id] === opt} onChange={() => handleAnswer(q.id, opt)} className="accent-yellow-400"/>
                        <span className="text-sm text-gray-700 group-hover:text-gray-900">{opt}</span>
                      </label>))}
                  </div>)}
              </div>);
        })}
        </div>

        {/* Suggestion */}
        <div className={`rounded-2xl border p-5 space-y-3 transition-colors ${suggestion.trim() ? "border-yellow-400 bg-yellow-50/40" : "border-gray-100 bg-white shadow-sm"}`}>
          <div className="flex items-start gap-3">
            <span className={`shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${suggestion.trim() ? "bg-yellow-400 text-gray-900" : "bg-gray-100 text-gray-500"}`}>✦</span>
            <div>
              <p className="text-sm font-medium text-gray-800">Any suggestions or additional comments?</p>
              <p className="text-xs text-gray-400 mt-0.5">Optional — help us serve you better</p>
            </div>
          </div>
          <div className="pl-9">
            <textarea rows={4} className="w-full border border-gray-200 rounded-xl px-4 py-2 text-sm text-gray-700 focus:outline-none focus:border-yellow-400 resize-none" placeholder="Share any suggestions to help us improve..." value={suggestion} onChange={(e) => setSuggestion(e.target.value)}/>
          </div>
        </div>

        {error && (<div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
            {error}
          </div>)}

        <button onClick={handleSubmit} disabled={submitting} className="w-full bg-yellow-600 hover:bg-yellow-500 text-gray-900 font-semibold py-3 rounded-xl transition-colors disabled:opacity-60 text-sm">
          {submitting ? "Submitting..." : "Submit Feedback"}
        </button>
      </div>
    </div>);
};
export default FeedbackPage;
