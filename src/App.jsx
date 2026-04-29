import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useParams, useNavigate } from 'react-router-dom';
import { createClient } from '@supabase/supabase-js';

// --- INITIALIZATION ---
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

// --- COURTROOM STYLES ---
const styles = {
  body: { backgroundColor: '#e2e8f0', minHeight: '100vh', margin: 0, fontFamily: '"Georgia", Times, serif' },
  container: { maxWidth: '1200px', margin: '0 auto', padding: '40px' },
  header: {
    background: '#0f172a', color: '#f8fafc', padding: '30px 50px', borderRadius: '12px 12px 0 0',
    display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
  },
  logo: { fontSize: '1.8rem', fontWeight: '800', textDecoration: 'none', color: '#fff', letterSpacing: '2px' },
  main: {
    background: '#fff', padding: '60px', borderRadius: '0 0 12px 12px',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', minHeight: '600px'
  },
  input: {
    width: '100%', padding: '15px', marginBottom: '20px', borderRadius: '4px', 
    border: '2px solid #cbd5e1', fontSize: '1.1rem', fontFamily: 'inherit', boxSizing: 'border-box'
  },
  btnAction: {
    padding: '12px 28px', background: '#334155', color: '#fff', border: 'none', 
    borderRadius: '4px', cursor: 'pointer', textDecoration: 'none', fontWeight: 'bold', fontSize: '0.9rem'
  },
  voteBtn: (color, disabled) => ({
    padding: '25px', background: disabled ? '#f1f5f9' : color, color: disabled ? '#94a3b8' : 'white',
    border: 'none', borderRadius: '4px', cursor: disabled ? 'not-allowed' : 'pointer',
    flex: 1, fontSize: '1.3rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px'
  }),
  stamp: {
    border: '4px solid #b91c1c', color: '#b91c1c', padding: '15px 30px', 
    fontWeight: 'bold', fontSize: '1.5rem', transform: 'rotate(-5deg)', display: 'inline-block', margin: '20px 0'
  }
};

// --- COMPONENTS ---

const Navbar = () => (
  <header style={styles.header}>
    <Link to="/" style={styles.logo}>🏛️ BE MY JURY</Link>
    <Link to="/new" style={{...styles.btnAction, background: '#f8fafc', color: '#0f172a'}}>+ FILE NEW COMPLAINT</Link>
  </header>
);

const Feed = () => {
  const [posts, setPosts] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchPosts = async () => {
      const { data } = await supabase.from('posts').select().order('created_at', { ascending: false });
      setPosts(data || []);
    };
    fetchPosts();
  }, []);

  return (
    <div style={styles.main}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '4px double #0f172a', paddingBottom: '20px', marginBottom: '40px'}}>
        <h1 style={{margin: 0, textTransform: 'uppercase', letterSpacing: '4px', fontSize: '2.5rem'}}>Official Court Docket</h1>
        <input style={{...styles.input, width: '350px', margin: 0}} placeholder="Search Case Files..." onChange={e => setSearch(e.target.value)} />
      </div>
      {posts.filter(p => p.title.toLowerCase().includes(search.toLowerCase())).map(post => {
        const isExpired = new Date() > new Date(post.deadline);
        return (
          <div key={post.id} style={{borderBottom: '1px solid #e2e8f0', padding: '30px 0', display: 'flex', justifyContent: 'space-between'}}>
            <div style={{flex: 2}}>
              <small style={{color: '#64748b', fontWeight: 'bold'}}>DOCKET #{post.id} • {isExpired ? "CLOSED" : "ACTIVE"}</small>
              <Link to={`/post/${post.id}`} style={{textDecoration: 'none', color: '#0f172a'}}>
                <h2 style={{margin: '10px 0', fontSize: '2rem'}}>{post.title}</h2>
              </Link>
              <div style={{color: '#475569'}}>⚖️ <b>{post.upvotes}</b> Guilty | <b>{post.downvotes || 0}</b> Not Guilty</div>
            </div>
            <div style={{flex: 1, textAlign: 'right', alignSelf: 'center'}}>
              <Link to={`/post/${post.id}`} style={styles.btnAction}>OPEN CASE FILE</Link>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const CreatePost = () => {
  const navigate = useNavigate();
  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    await supabase.from('posts').insert([{
      title: formData.get('title'),
      content: formData.get('content'),
      image_url: formData.get('image_url'),
      deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
    }]);
    navigate('/');
  };

  return (
    <div style={styles.main}>
      <h1 style={{textAlign: 'center', borderBottom: '2px solid #0f172a', paddingBottom: '20px'}}>AFFIDAVIT OF COMPLAINT</h1>
      <form onSubmit={handleSubmit} style={{marginTop: '40px', display: 'flex', flexDirection: 'column', gap: '20px'}}>
        <input name="title" required style={styles.input} placeholder="Case Title / Charge..." />
        <textarea name="content" required style={{...styles.input, height: '200px'}} placeholder="Provide your full testimony..." />
        <input name="image_url" style={styles.input} placeholder="Exhibit A Image URL..." />
        <button type="submit" style={{...styles.btnAction, padding: '20px', fontSize: '1.3rem'}}>SUBMIT FOR JUDICIAL REVIEW</button>
      </form>
    </div>
  );
};

const PostDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');

  const fetchData = async () => {
    const { data: postData } = await supabase.from('posts').select().eq('id', id).single();
    const { data: commentData } = await supabase.from('comments').select().eq('post_id', id).order('created_at', { ascending: true });
    setPost(postData);
    setComments(commentData || []);
  };

  useEffect(() => { fetchData(); }, [id]);

  const handleVote = async (field) => {
    const { data } = await supabase.from('posts').update({ [field]: (post[field] || 0) + 1 }).eq('id', id).select().single();
    setPost(data);
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    await supabase.from('comments').insert([{ post_id: id, text: newComment }]);
    setNewComment('');
    fetchData();
  };

  if (!post) return <div style={styles.main}><h1>Accessing Secure Records...</h1></div>;
  const isExpired = new Date() > new Date(post.deadline);
  const verdict = post.upvotes > (post.downvotes || 0) ? "GUILTY" : "NOT GUILTY";

  return (
    <div style={styles.main}>
      <div style={{textAlign: 'center', borderBottom: '4px double #0f172a', paddingBottom: '30px', marginBottom: '50px'}}>
        <h1 style={{fontSize: '3.5rem', margin: '0 0 15px 0', lineHeight: '1.2', color: '#0f172a'}}>{post.title}</h1>
        <p style={{color: '#64748b', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '2px', margin: 0}}>
          OFFICIAL TRANSCRIPT - FILED {new Date(post.created_at).toLocaleDateString()}
        </p>
        <p style={{color: isExpired ? '#b91c1c' : '#1e293b', marginTop: '10px', fontWeight: 'bold'}}>
          {isExpired ? "JURY DISMISSED - VERDICT FINAL" : `JURY DELIBERATION ENDS: ${new Date(post.deadline).toLocaleString()}`}
        </p>
      </div>

      <div style={{display: 'flex', gap: '60px', alignItems: 'flex-start'}}>
        <div style={{flex: 1}}>
          <h3 style={{textTransform: 'uppercase', borderBottom: '2px solid #0f172a', paddingBottom: '10px'}}>Exhibit A</h3>
          {post.image_url ? (
            <img src={post.image_url} alt="Evidence" style={{width: '100%', border: '10px solid #fff', boxShadow: '0 10px 20px rgba(0,0,0,0.15)'}} />
          ) : <div style={{height: '350px', border: '3px dashed #cbd5e1', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>No Evidence Filed</div>}
        </div>
        <div style={{flex: 1.2}}>
          <h3 style={{textTransform: 'uppercase', borderBottom: '2px solid #0f172a', paddingBottom: '10px'}}>The Testimony</h3>
          <p style={{fontSize: '1.4rem', lineHeight: '1.9', fontStyle: 'italic'}}>"{post.content}"</p>
          {isExpired && <div style={{textAlign: 'center'}}><div style={styles.stamp}>FINAL VERDICT: {verdict}</div></div>}
        </div>
      </div>

      <div style={{display: 'flex', gap: '30px', marginTop: '60px'}}>
        <button disabled={isExpired} onClick={() => handleVote('upvotes')} style={styles.voteBtn('#0f172a', isExpired)}>GUILTY ({post.upvotes})</button>
        <button disabled={isExpired} onClick={() => handleVote('downvotes')} style={styles.voteBtn('#475569', isExpired)}>NOT GUILTY ({post.downvotes || 0})</button>
      </div>

      {/* PUBLIC COMMENTS SECTION */}
      <div style={{marginTop: '60px', borderTop: '2px solid #0f172a', paddingTop: '30px'}}>
        <h3 style={{textTransform: 'uppercase'}}>Public Deliberation (Comments)</h3>
        <div style={{marginBottom: '20px'}}>
          {comments.map(c => (
            <div key={c.id} style={{padding: '15px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontSize: '1.1rem'}}>
              <small style={{color: '#64748b'}}>{new Date(c.created_at).toLocaleString()}:</small>
              <p style={{margin: '5px 0 0 0'}}>{c.text}</p>
            </div>
          ))}
        </div>
        <form onSubmit={handleAddComment} style={{display: 'flex', gap: '10px'}}>
          <input style={{...styles.input, marginBottom: 0}} value={newComment} onChange={e => setNewComment(e.target.value)} placeholder="Add your legal opinion..." />
          <button type="submit" style={styles.btnAction}>POST</button>
        </form>
      </div>

      <div style={{marginTop: '40px', textAlign: 'right', borderTop: '1px solid #f1f5f9', paddingTop: '20px'}}>
        <button onClick={() => navigate(`/edit/${id}`)} style={{background: 'none', border: 'none', textDecoration: 'underline', cursor: 'pointer', fontSize: '1rem', color: '#64748b'}}>Amend Legal Record</button>
        <button onClick={() => supabase.from('posts').delete().eq('id', id).then(() => navigate('/'))} style={{marginLeft: '30px', color: '#b91c1c', border: 'none', background: 'none', cursor: 'pointer', fontSize: '1rem'}}>Withdraw Case</button>
      </div>
    </div>
  );
};

const EditPost = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState({ title: '', content: '', image_url: '' });

  useEffect(() => {
    supabase.from('posts').select().eq('id', id).single().then(({ data }) => data && setPost(data));
  }, [id]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    await supabase.from('posts').update({ title: post.title, content: post.content, image_url: post.image_url }).eq('id', id);
    navigate(`/post/${id}`);
  };

  return (
    <div style={styles.main}>
      <h1 style={{borderBottom: '2px solid #0f172a', paddingBottom: '20px'}}>AMEND COURT FILING</h1>
      <form onSubmit={handleUpdate} style={{marginTop: '40px', display: 'flex', flexDirection: 'column', gap: '25px'}}>
        <input value={post.title} onChange={e => setPost({ ...post, title: e.target.value })} style={styles.input} />
        <textarea value={post.content} onChange={e => setPost({ ...post, content: e.target.value })} style={{...styles.input, height: '250px'}} />
        <input value={post.image_url || ''} onChange={e => setPost({ ...post, image_url: e.target.value })} style={styles.input} />
        <button type="submit" style={styles.btnAction}>COMMIT AMENDMENTS</button>
      </form>
    </div>
  );
};

export default function App() {
  return (
    <div style={styles.body}>
      <BrowserRouter>
        <div style={styles.container}>
          <Navbar />
          <Routes>
            <Route path="/" element={<Feed />} />
            <Route path="/new" element={<CreatePost />} />
            <Route path="/post/:id" element={<PostDetail />} />
            <Route path="/edit/:id" element={<EditPost />} />
          </Routes>
        </div>
      </BrowserRouter>
    </div>
  );
}