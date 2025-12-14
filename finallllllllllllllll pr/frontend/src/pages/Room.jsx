import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import axios from 'axios';
import toast from 'react-hot-toast';

const Room = () => {
  const { code } = useParams();
  const navigate = useNavigate();
  const { api } = useAuth();
  const { joinRoom } = useSocket();

  useEffect(() => {
    joinRoom(code);
    navigate(`/room/${code}/role`);
  }, [code]);

  return <div>Loading...</div>;
};

export default Room;

