import { useEffect, useState } from "react";
import axios from "axios";
import Navbar from "../components/Navbar";
import Random from "../components/Random";
import Topic from "../components/Topic";

const QuestionPage = () => {
  const [topics, setTopics] = useState([]);
  const [openTopic, setOpenTopic] = useState(null);
  const [topicQuestions, setTopicQuestions] = useState({});
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [loadingQuestions, setLoadingQuestions] = useState({});

  const fetchTopics = async () => {
    try {
      setLoadingTopics(true);
      const response = await axios.get("http://localhost:8443/api/ques/getTopics", {
        withCredentials: true,
      });

      // backend returns rows like [{ topic: 'Arrays' }, ...]
      const data = response.data?.data || [];
      const mapped = data.map((r) => (typeof r === "string" ? r : r.topic));
      setTopics(mapped);
    } catch (err) {
      console.error("Failed to fetch topics", err);
      setTopics([]);
    } finally {
      setLoadingTopics(false);
    }
  };

  const fetchQuestionsForTopic = async (topic) => {
    if (!topic) return;
    // avoid refetch if already loaded
    if (topicQuestions[topic]) return;

    try {
      setLoadingQuestions((s) => ({ ...s, [topic]: true }));
      const response = await axios.get(
        `http://localhost:8443/api/ques/getQuestions?topic=${encodeURIComponent(topic)}`,
        { withCredentials: true }
      );

      const questions = response.data?.data || [];
      console.log(questions);
      setTopicQuestions((s) => ({ ...s, [topic]: questions }));
      console.log(topicQuestions)
    } catch (err) {
      console.error(`Failed to fetch questions for topic ${topic}`, err);
      setTopicQuestions((s) => ({ ...s, [topic]: [] }));
    } finally {
      setLoadingQuestions((s) => ({ ...s, [topic]: false }));
    }
  };

  useEffect(() => {
    fetchTopics();
  }, []);

  const handleToggleTopic = (topic) => {
    if (openTopic === topic) {
      setOpenTopic(null);
      return;
    }

    setOpenTopic(topic);
    fetchQuestionsForTopic(topic);
  };

  return (
    <div>
      <Navbar />
      <Random />

      <section className="topics-list">
        {loadingTopics && <div>Loading topics...</div>}

        {!loadingTopics && topics.length === 0 && (
          <div>No topics available</div>
        )}

        {topics.map((topic) => (
          <Topic
            key={topic}
            topic={topic}
            isOpen={openTopic === topic}
            onToggle={handleToggleTopic}
            questions={topicQuestions[topic] || []}
          />
        ))}
      </section>
    </div>
  );
};

export default QuestionPage;
